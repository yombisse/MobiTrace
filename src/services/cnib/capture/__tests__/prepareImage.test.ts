import { prepareForOcr } from '../prepareImage';
import { safeResizeImage } from '../safeResize';

// Mock Image.getSize
jest.mock('react-native', () => ({
  Image: {
    getSize: jest.fn(),
  },
}));

// Mock safeResizeImage
jest.mock('../safeResize', () => ({
  safeResizeImage: jest.fn(),
}));

describe('prepareForOcr', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return original URI if already small enough', async () => {
    const { Image } = require('react-native');
    Image.getSize.mockImplementation((uri, callback) => callback(1000, 800));

    const result = await prepareForOcr('file://test.jpg');
    expect(result).toBe('file://test.jpg');
    const { safeResizeImage } = require('../safeResize');
    expect(safeResizeImage).not.toHaveBeenCalled();
  });

  it('should resize if image is larger than MAX_LONG_SIDE', async () => {
    const { Image } = require('react-native');
    Image.getSize.mockImplementation((uri, callback) => callback(3000, 2400));
    const { safeResizeImage } = require('../safeResize');
    safeResizeImage.mockResolvedValue('file://resized.jpg');

    const result = await prepareForOcr('file://test.jpg');
    expect(result).toBe('file://resized.jpg');
    expect(safeResizeImage).toHaveBeenCalledWith(
      'file://test.jpg',
      2000,
      1600,
      'JPEG',
      85,
      0,
      undefined,
      false,
      { mode: 'contain', onlyScaleDown: true }
    );
  });

  it('should return original URI if dimensions are 0', async () => {
    const { Image } = require('react-native');
    Image.getSize.mockImplementation((uri, callback) => callback(0, 0));

    const result = await prepareForOcr('file://test.jpg');
    expect(result).toBe('file://test.jpg');
    const { safeResizeImage } = require('../safeResize');
    expect(safeResizeImage).not.toHaveBeenCalled();
  });

  it('should return original URI if dimensions are NaN', async () => {
    const { Image } = require('react-native');
    Image.getSize.mockImplementation((uri, callback) => callback(NaN, NaN));

    const result = await prepareForOcr('file://test.jpg');
    expect(result).toBe('file://test.jpg');
    const { safeResizeImage } = require('../safeResize');
    expect(safeResizeImage).not.toHaveBeenCalled();
  });

  it('should return original URI if dimensions are undefined', async () => {
    const { Image } = require('react-native');
    Image.getSize.mockImplementation((uri, callback) => callback(undefined, undefined));

    const result = await prepareForOcr('file://test.jpg');
    expect(result).toBe('file://test.jpg');
    const { safeResizeImage } = require('../safeResize');
    expect(safeResizeImage).not.toHaveBeenCalled();
  });

  it('should return original URI if resizing fails', async () => {
    const { Image } = require('react-native');
    Image.getSize.mockImplementation((uri, callback) => callback(3000, 2400));
    const { safeResizeImage } = require('../safeResize');
    safeResizeImage.mockRejectedValue(new Error('Resize failed'));

    const result = await prepareForOcr('file://test.jpg');
    expect(result).toBe('file://test.jpg');
  });

  it('should return original URI if Image.getSize fails', async () => {
    const { Image } = require('react-native');
    Image.getSize.mockImplementation((uri, callback, errorCallback) => {
      if (errorCallback) errorCallback(new Error('Invalid image'));
    });

    const result = await prepareForOcr('file://test.jpg');
    expect(result).toBe('file://test.jpg');
  });
});
