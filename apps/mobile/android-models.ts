import { Directory, File, Paths } from 'expo-file-system';
import { copyAsync } from 'expo-file-system/legacy';
import { modelRoot, offlineWeights, offlineFilesReady } from './offline-scan';

let pending: Promise<void> | undefined;

async function unpack() {
  const root = new Directory(modelRoot);
  root.create({idempotent: true});
  for (const {name, bytes} of offlineWeights) {
    const target = new File(root, name);
    const partial = new File(root, name + '.part');
    if (partial.exists) partial.delete();
    if (target.size === bytes) continue;
    if (target.exists) target.delete();
    if (Paths.availableDiskSpace < bytes + 64 * 1024 * 1024) throw Error('Storage full');
    try {
      // Android streams APK assets natively. Never allocate a GGUF in JS.
      await copyAsync({from: 'asset:///ocr/' + name, to: partial.uri});
      if (partial.size !== bytes) throw Error('Incomplete model');
      await partial.move(target);
    } catch (error) {
      if (partial.exists) partial.delete();
      throw error;
    }
  }
  if (!offlineFilesReady()) throw Error('Missing bundled reader');
}

export function prepareAndroidModels() {
  return pending ??= unpack().finally(() => { pending = undefined; });
}
