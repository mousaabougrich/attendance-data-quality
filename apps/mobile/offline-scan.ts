import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { parseOfflineTable } from './offline-table';
import type { LlamaContext } from 'llama.rn';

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

export async function offlineScan(uri: string, signal: AbortSignal) {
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
    const image = ImageManipulator.manipulate(uri, {maxWidth: 1000, maxHeight: 1000});
    try {
      const render = await image.renderAsync();
      try {
        jpeg = new File((await render.saveAsync({format: SaveFormat.JPEG, compress: .93})).uri);
      } finally { render.release(); }
    } finally { image.release(); }
    check();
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
    const result = await context.completion({
      messages: [{role: 'user', content: [
        {type: 'image_url', image_url: {url: jpeg.uri}},
        {type: 'text', text: 'Table Recognition:'},
      ]}], n_predict: 2500, temperature: 0,
    });
    check();
    if (result.truncated || result.stopped_limit || !result.stopped_eos) throw Error('Incomplete output');
    return {table: parseOfflineTable(result.text), rows: [], page_cropped: false,
      offlineSeconds: (performance.now() - started) / 1000};
  } finally {
    signal.removeEventListener('abort', stop);
    try { await context?.release(); } finally {
      running = false;
      if (jpeg?.exists) jpeg.delete();
    }
  }
}
