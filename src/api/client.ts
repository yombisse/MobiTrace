import axios from 'axios';
import * as Keychain from 'react-native-keychain';

const API_BASE_URL = __DEV__ 
  ? 'http://10.0.2.2:8000' // Android emulator localhost
  : 'https://your-api.com'; // Production URL

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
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
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle 401 errors
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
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
