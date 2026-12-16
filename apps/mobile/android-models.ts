import * as Picker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { offlineWeights, offlineFilesReady } from './offline-scan';

export async function importAndroidModels() {
  for (const { name, bytes } of offlineWeights) {
    const destination = new File(Paths.document, name);
    if (destination.size === bytes) continue;
    const pick = await Picker.getDocumentAsync({ copyToCacheDirectory: true });
    if (pick.canceled) return false;
    const asset = pick.assets[0];
    const cached = new File(asset.uri);
    try {
      if (asset.name !== name || cached.size !== bytes) throw Error('Incorrect model file');
      if (destination.exists) destination.delete();
      cached.move(destination);
    } finally {
      if (cached.exists && cached.uri !== destination.uri) cached.delete();
    }
  }
  return offlineFilesReady();
}
