import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

// Normalize native photo formats before crossing the JPEG/PNG-only API boundary.
export async function photoUploadBytes(uri: string): Promise<Uint8Array<ArrayBuffer>> {
  const context = ImageManipulator.manipulate(uri, { maxWidth: 3000, maxHeight: 3000 });
  let temporary: File | undefined;
  try {
    const rendered = await context.renderAsync();
    try {
      const jpeg = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.95 });
      temporary = new File(jpeg.uri);
    } finally {
      rendered.release();
    }
    const bytes = await temporary.bytes();
    if (bytes.length < 3 || bytes.length > 20_000_000 ||
        bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
      throw Error('JPEG preparation failed');
    }
    return new Uint8Array(bytes);
  } finally {
    context.release();
    try { if (temporary?.exists) temporary.delete(); } catch { /* Cache cleanup must not hide the conversion result. */ }
  }
}
