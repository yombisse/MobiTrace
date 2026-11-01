import { NativeModules, Platform } from 'react-native';

export const CNIB_MAX_LONG_SIDE = 2000;

type PreparedCnibImage = { uri: string; thumbnailUri: string };

const nativeCnibImage = NativeModules?.CnibImage as {
  prepare(uri: string, maxSide: number): Promise<PreparedCnibImage>;
  delete(uri: string): Promise<boolean>;
} | undefined;

export async function prepareCnibImage(uri: string): Promise<PreparedCnibImage> {
  if (Platform.OS !== 'android' || !nativeCnibImage) {
    throw new Error('La préparation native sécurisée de cette image n’est pas disponible.');
  }
  return nativeCnibImage.prepare(uri, CNIB_MAX_LONG_SIDE);
}

export async function deletePreparedCnibImage(uri: string | null | undefined): Promise<void> {
  if (!uri || Platform.OS !== 'android' || !nativeCnibImage) return;
  await nativeCnibImage.delete(uri).catch(() => undefined);
}
