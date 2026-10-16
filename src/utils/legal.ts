import { Alert, Linking } from 'react-native';
import apiClient from '../api/client';

export function getLegalNoticeUrl(): string {
  const apiBaseUrl = apiClient.defaults.baseURL;
  if (!apiBaseUrl) {
    throw new Error('L’URL de l’API n’est pas configurée.');
  }

  const siteBaseUrl = apiBaseUrl
    .replace(/\/api\/v\d+\/?$/i, '')
    .replace(/\/+$/, '');

  return `${siteBaseUrl}/mentions-legales`;
}

export async function openLegalNotice(): Promise<void> {
  try {
    await Linking.openURL(getLegalNoticeUrl());
  } catch (error) {
    console.error('Unable to open legal notice:', error);
    Alert.alert(
      'Page indisponible',
      'Impossible d’ouvrir les conditions d’utilisation et la politique de confidentialité. Réessayez plus tard.',
    );
  }
}
