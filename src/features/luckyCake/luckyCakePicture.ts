import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';

/** The lucky cake picture (1024×512), drawn from `assets/lucky-cake/lucky-cake.svg`. */
export const LUCKY_CAKE_PICTURE = require('../../../assets/lucky-cake/lucky-cake.jpg');

/**
 * iOS shows a notification's picture from a file attachment, and moves that file into its own store
 * when the notification is booked. So each morning gets its own copy in the cache, named after the
 * morning's id. Null when the picture cannot be copied: the morning is then booked without it.
 */
export async function luckyCakeAttachmentUri(id: string): Promise<string | null> {
  try {
    const [asset] = await Asset.loadAsync(LUCKY_CAKE_PICTURE);
    if (!asset?.localUri) return null;
    const folder = new Directory(Paths.cache, 'lucky-cake');
    folder.create({ idempotent: true, intermediates: true });
    const copy = new File(folder, `${id}.jpg`);
    new File(asset.localUri).copySync(copy, { overwrite: true });
    return copy.uri;
  } catch {
    return null;
  }
}
