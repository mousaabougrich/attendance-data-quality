import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { parseOfflineTable } from './offline-table';
import type { LlamaContext } from 'llama.rn';
import { requireNativeModule } from 'expo';
import { gradeBlock, type GradeEngine, type GradeAssets } from './grade-block';

const model = 'PaddleOCR-VL-1.8-GGUF';
export const offlineWeights = [
  { name: model + '.gguf', bytes: 935768736 },
  { name: model + '-mmproj.gguf', bytes: 881770560 },
] as const;
export const modelRoot = Platform.OS === 'android'
  ? new Directory(Paths.document, 'bundled-vl18-v1') : Paths.document;
let running = false;

export function offlineFilesReady() {
  return offlineWeights.every(({name, bytes}) => new File(modelRoot, name).size === bytes);
}

export async function offlineScan(uri: string, signal: AbortSignal, progress?: (section:number)=>void) {
  if (running || !offlineFilesReady()) throw Error('Model unavailable');
  running = true;
  const started = performance.now();
  let context: LlamaContext | undefined;
  let jpeg: File | undefined;
  const stop = () => { void context?.stopCompletion().catch(() => {}); };
  const check = () => { if (signal.aborted) throw Error('Scan cancelled'); };
  try {
    // Load the native binding only when local recognition is requested.
    const { initLlama } = require('llama.rn') as typeof import('llama.rn');
    const side = progress ? 1600 : 1000;
    const image = ImageManipulator.manipulate(uri, {maxWidth:side,maxHeight:side});
    try {
      const render = await image.renderAsync();
      try {
        jpeg = new File((await render.saveAsync({format: SaveFormat.JPEG, compress: progress ? 1 : .93})).uri);
      } finally { render.release(); }
    } finally { image.release(); }
    check();
    let grid: GradeAssets | undefined;
    if (progress) {
      grid = await requireNativeModule<GradeEngine>('MousaaidGrid').prepare(jpeg.uri);
      check();
      if (grid.blocks.length!==5 || grid.cells.length!==325 || grid.features.length!==325)
        throw Error('Incomplete grid');
    }
    context = await initLlama({
      model: new File(modelRoot, model + '.gguf').uri, n_ctx: 4096,
      n_gpu_layers: Platform.OS === 'ios' ? 99 : 0, n_threads: 2, n_batch: 256, n_ubatch: 128, ctx_shift: false,
    });
    check();
    const enabled = await context.initMultimodal({
      path: new File(modelRoot, model + '-mmproj.gguf').uri, use_gpu: Platform.OS === 'ios',
    });
    if (!enabled || !(await context.getMultimodalSupport()).vision) throw Error('Vision unavailable');
    check();
    signal.addEventListener('abort', stop);
    const reader=context;
    async function read(input:string, limit:number) {
      check();
      const result = await reader.completion({
      messages: [{role: 'user', content: [
        {type: 'image_url', image_url: {url: input}},
        {type: 'text', text: 'Table Recognition:'},
      ]}], n_predict: limit, temperature: 0,
    });
    check();
    if (result.truncated || result.stopped_limit || !result.stopped_eos) throw Error('Incomplete output');
      return parseOfflineTable(result.text);
    }
    const table:string[][]=[];
    if (grid) {
      for (const [index,data] of grid.blocks.entries()) {
        check();
        progress?.(index+1);
        const block=new File(Paths.cache,'grade-'+Date.now()+'-'+index+'.jpg');
        try {
          block.create();
          await block.write(data,{encoding:'base64'});
          table.push(...gradeBlock(await read(block.uri,460)));
        } finally { if (block.exists) block.delete(); }
      }
    } else table.push(...await read(jpeg.uri,2500));
    return {table, grades:grid && {cells:grid.cells,features:grid.features}, rows: [], page_cropped: false,
      offlineSeconds: (performance.now() - started) / 1000};
  } finally {
    signal.removeEventListener('abort', stop);
    try { await context?.release(); } finally {
      running = false;
      if (jpeg?.exists) jpeg.delete();
    }
  }
}
