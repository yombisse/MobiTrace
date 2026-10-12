import axios from 'axios';
import * as Keychain from 'react-native-keychain';

const API_BASE_URL = 'https://mobitrace-api.onrender.com/api/v1';
//
//  const API_BASE_URL= 'https://mobitraceapibyfandie.dockhosting.dev/api/v1';
// const API_BASE_URL = 'https://headscarf-spotless-onto.ngrok-free.dev/api/v1';
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  timeout: 30000, // 30 second timeout
});

// Request interceptor to add Bearer token
apiClient.interceptors.request.use(
  async (config) => {
    try {
      const credentials = await Keychain.getGenericPassword();
      if (credentials) {
        config.headers.Authorization = `Bearer ${credentials.password}`;
      }
    } catch (error) {
      // Token not found or error reading from keychain
    }

    // Log request details for debugging (development only)
    if (__DEV__) {
      console.log('🚀 API Request:', {
        method: config.method?.toUpperCase(),
        url: (config.baseURL || '') + (config.url || ''),
      });
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
apiClient.interceptors.response.use(
  (response) => {
    // Log successful response (development only)
    if (__DEV__) {
      console.log('✅ API Response:', {
        status: response.status,
        url: response.config.url,
      });
    }
    return response;
  },
  async (error) => {
    // Log error details (development only)
    if (__DEV__) {
      console.error('❌ API Error:', {
        status: error.response?.status,
        url: error.config?.url,
      });
    }

    if (error.response?.status === 401) {
      // Token expired or invalid, clear session
      try {
        await Keychain.resetGenericPassword();
      } catch (e) {
        // Ignore error clearing keychain
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
