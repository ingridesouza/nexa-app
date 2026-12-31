import * as DocumentPicker from 'expo-document-picker';
import { Platform } from 'react-native';

import type { ImportFormats } from '../types/imports';

type Picked = { assets: DocumentPicker.DocumentPickerAsset[]; error?: string };

/** Opens the file picker restricted to what the server says it can read. */
export async function pickAttachments({ extensions, mime_types }: ImportFormats): Promise<Picked> {
  const picked = await DocumentPicker.getDocumentAsync({
    copyToCacheDirectory: true,
    multiple: true,
    // Browsers filter by extension; phones only understand file types.
    type: Platform.OS === 'web' ? extensions : mime_types,
  });
  const chosen = picked.canceled ? [] : (picked.assets ?? []);
  // Pickers can be talked out of their filter, so check the name too.
  const assets = chosen.filter((asset) =>
    extensions.some((extension) => asset.name.toLowerCase().endsWith(extension)),
  );
  if (assets.length < chosen.length) {
    return { assets, error: `Envie arquivos ${extensions.join(', ')}.` };
  }
  return { assets };
}
