import axios from 'axios';
import * as Keychain from 'react-native-keychain';

// const API_BASE_URL = 'https://mobitrace-api.onrender.com/api/v1';
// const API_BASE_URL= 'https://mobitraceapibyfandie.dockhosting.dev/api/v1';
const API_BASE_URL = 'https://headscarf-spotless-onto.ngrok-free.dev/api/v1';
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  timeout: 30000, // 30 second timeout
});

// Request interceptor to add Bearer token and log requests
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

    // Log request details for debugging
    console.log('🚀 API Request:', {
      method: config.method?.toUpperCase(),
      url: (config.baseURL || '') + (config.url || ''),
      data: config.data,
      headers: {
        ...config.headers,
        Authorization: config.headers.Authorization ? 'Bearer ***' : undefined,
      },
    });

    return config;
  },
  (error) => {
    console.error('❌ Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors and log responses
apiClient.interceptors.response.use(
  (response) => {
    // Log successful response
    console.log('✅ API Response:', {
      status: response.status,
      url: response.config.url,
      data: response.data,
    });
    return response;
  },
  async (error) => {
    // Log error details
    console.error('❌ API Error:', {
      message: error.message,
      status: error.response?.status,
      statusText: error.response?.statusText,
      url: error.config?.url,
      data: error.response?.data,
    });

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
