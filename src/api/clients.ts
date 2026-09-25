import apiClient from './client';
import * as Keychain from 'react-native-keychain';
import RNFetchBlob from 'react-native-blob-util';

export interface ScanCNIBRequest {
  recto: string; // File URI
  verso: string; // File URI
}

export interface ScanCNIBResponse {
  success: boolean;
  data: {
    nom: string | null;
    prenoms: string | null;
    date_naissance: string | null;
    nationalite: string | null;
    type_piece: string | null;
    numero_piece: string | null;
    date_delivrance_piece: string | null;
    date_expiration_piece: string | null;
  };
}

export async function scanCNIB(payload: ScanCNIBRequest): Promise<ScanCNIBResponse> {
  console.log('Scanning CNIB with payload:', { recto: payload.recto, verso: payload.verso });

  // Récupérer le token pour l'authentification
  const credentials = await Keychain.getGenericPassword();
  const token = credentials === false ? null : credentials.password;

  if (!token) {
    throw new Error('Non authentifié');
  }

  const url = `${apiClient.defaults.baseURL}/clients/scan-cnib`;

  try {
    const response = await RNFetchBlob.fetch(
      'POST',
      url,
      {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'multipart/form-data',
        Accept: 'application/json',
      },
      [
        {
          name: 'recto',
          filename: 'recto.jpg',
          data: RNFetchBlob.wrap(payload.recto),
          type: 'image/jpeg',
        },
        {
          name: 'verso',
          filename: 'verso.jpg',
          data: RNFetchBlob.wrap(payload.verso),
          type: 'image/jpeg',
        },
      ],
    );

    const status = response.info().status;

    if (status !== 200) {
      let errorMessage = 'Erreur inconnue';
      try {
        const errorBody = JSON.parse(response.data);
        errorMessage = errorBody?.message || 'Erreur inconnue';
        console.error('Backend error details:', errorBody);
      } catch (parseError) {
        if (status === 404) {
          errorMessage = 'Endpoint scan-cnib non disponible';
        } else if (status === 500) {
          errorMessage = 'Erreur serveur';
        } else {
          errorMessage = `Erreur HTTP ${status}`;
        }
      }
      throw new Error(errorMessage);
    }

    const result = JSON.parse(response.data);
    console.log('✅ Scan CNIB Response:', result);
    return result;
  } catch (error: any) {
    console.error('❌ Scan CNIB Error:', error);
    throw error;
  }
}
