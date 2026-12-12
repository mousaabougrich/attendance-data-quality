import { readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { createRequire } from 'node:module';
import { createWorker, OEM, PSM } from 'tesseract.js';

const { language, cells } = JSON.parse(readFileSync(0, 'utf8'));
const require = createRequire(import.meta.url);
const langPath = dirname(require.resolve(
  `@tesseract.js-data/${language}/4.0.0_best_int/${language}.traineddata.gz`,
));
const worker = await createWorker(language, OEM.LSTM_ONLY, { langPath, cacheMethod: 'none' });
try {
  await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_LINE, user_defined_dpi: '300' });
  const results = [];
  for (const cell of cells) {
    if (cell === null) {
      results.push({ text: '', confidence: null });
      continue;
    }
    const { data } = await worker.recognize(Buffer.from(cell, 'base64'));
    results.push({ text: data.text.trim(), confidence: data.confidence });
  }
  process.stdout.write(JSON.stringify(results));
} finally {
  await worker.terminate();
}
