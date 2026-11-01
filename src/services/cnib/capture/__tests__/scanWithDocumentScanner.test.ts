import { scanWithDocumentScanner } from '../scanWithDocumentScanner';

jest.mock('react-native-blob-util', () => ({
  __esModule: true,
  default: { fs: { stat: jest.fn().mockResolvedValue({ size: 500000 }) } },
}));

// Mock the document scanner library
jest.mock('@dariyd/react-native-document-scanner', () => ({
  launchScanner: jest.fn(),
}));

describe('scanWithDocumentScanner', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return URI when scan succeeds', async () => {
    const { launchScanner } = require('@dariyd/react-native-document-scanner');
    launchScanner.mockResolvedValue({
      didCancel: false,
      error: false,
      images: [
        {
          uri: 'file://scanned.jpg',
          width: 2000,
          height: 1260,
          fileSize: 500000,
          type: 'image/jpeg',
          fileName: 'scanned.jpg',
        },
      ],
    });

    const result = await scanWithDocumentScanner();

    expect(result).toEqual({
      uri: 'file://scanned.jpg',
      width: 2000,
      height: 1260,
      cancelled: false,
    });
  });

  it('should return cancelled=true when user cancels', async () => {
    const { launchScanner } = require('@dariyd/react-native-document-scanner');
    launchScanner.mockResolvedValue({
      didCancel: true,
      error: false,
      images: [],
    });

    const result = await scanWithDocumentScanner();

    expect(result).toEqual({
      uri: '',
      width: 0,
      height: 0,
      cancelled: true,
    });
  });

  it('should return error when scanner returns error', async () => {
    const { launchScanner } = require('@dariyd/react-native-document-scanner');
    launchScanner.mockResolvedValue({
      didCancel: false,
      error: true,
      errorMessage: 'Camera permission denied',
      images: [],
    });

    const result = await scanWithDocumentScanner();

    expect(result).toEqual({
      uri: '',
      width: 0,
      height: 0,
      cancelled: false,
      error: 'Camera permission denied',
    });
  });

  it('should return error when native exception occurs', async () => {
    const { launchScanner } = require('@dariyd/react-native-document-scanner');
    launchScanner.mockRejectedValue(new Error('Scanner not available'));

    const result = await scanWithDocumentScanner();

    expect(result).toEqual({
      uri: '',
      width: 0,
      height: 0,
      cancelled: false,
      error: 'Scanner not available',
    });
  });

  it('should return error when no images in result', async () => {
    const { launchScanner } = require('@dariyd/react-native-document-scanner');
    launchScanner.mockResolvedValue({
      didCancel: false,
      error: false,
      images: [],
    });

    const result = await scanWithDocumentScanner();

    expect(result).toEqual({
      uri: '',
      width: 0,
      height: 0,
      cancelled: false,
      error: 'Aucune image scannée',
    });
  });

  it('should handle dimensions 0', async () => {
    const { launchScanner } = require('@dariyd/react-native-document-scanner');
    launchScanner.mockResolvedValue({
      didCancel: false,
      error: false,
      images: [
        {
          uri: 'file://scanned.jpg',
          width: 0,
          height: 0,
          fileSize: 500000,
          type: 'image/jpeg',
          fileName: 'scanned.jpg',
        },
      ],
    });

    const result = await scanWithDocumentScanner();

    expect(result).toEqual({
      uri: 'file://scanned.jpg',
      width: 0,
      height: 0,
      cancelled: false,
    });
  });

  it('should handle NaN dimensions', async () => {
    const { launchScanner } = require('@dariyd/react-native-document-scanner');
    launchScanner.mockResolvedValue({
      didCancel: false,
      error: false,
      images: [
        {
          uri: 'file://scanned.jpg',
          width: NaN,
          height: NaN,
          fileSize: 500000,
          type: 'image/jpeg',
          fileName: 'scanned.jpg',
        },
      ],
    });

    const result = await scanWithDocumentScanner();

    expect(result).toEqual({
      uri: 'file://scanned.jpg',
      width: NaN,
      height: NaN,
      cancelled: false,
    });
  });
});
