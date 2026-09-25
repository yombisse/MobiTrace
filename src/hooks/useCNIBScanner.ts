import { useState, useCallback, useRef } from 'react';
import { useCameraDevice } from 'react-native-vision-camera';
import { CNIBExtractionService } from '../services/cnib/CNIBExtractionService';
import { CNIBExtractionResult, OCRFrameData } from '../services/cnib/types';

export function useCNIBScanner(isFocused = true) {
  const [isScanning, setIsScanning] = useState(false);
  const [extractionResult, setExtractionResult] = useState<CNIBExtractionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Call hook unconditionally to avoid hooks order issues
  const device = useCameraDevice('back');

  // Process OCR data on JS thread (placeholder for v5 OCR integration)
  const processOCRData = useCallback((ocrData: any) => {
    try {
      const ocrFrameData: OCRFrameData = {
        text: ocrData.text || '',
        confidence: ocrData.confidence,
        result: ocrData.result,
      };

      const result = CNIBExtractionService.extractFromOCR(ocrFrameData);
      
      if (result.success) {
        setExtractionResult(result);
        setIsScanning(false);
      }
    } catch (err) {
      console.error('[useCNIBScanner] OCR Processing Error:', err);
      setError('OCR processing failed');
    }
  }, []);

  // Note: In Vision Camera v5, the OCR plugin API has changed significantly
  // The frame processor system has been replaced with a new architecture
  // For now, we'll return null for frameProcessor and document this limitation
  // Future integration will require updating to the new v5 OCR plugin API
  const frameProcessor = useRef<null>(null);

  // Start scanning
  const startScanning = useCallback(() => {
    if (!device) {
      setError('No camera device available');
      return;
    }
    setIsScanning(true);
    setExtractionResult(null);
    setError(null);
  }, [device]);

  // Stop scanning
  const stopScanning = useCallback(() => {
    setIsScanning(false);
  }, []);

  // Reset scanner state
  const resetScanner = useCallback(() => {
    setExtractionResult(null);
    setError(null);
    setIsScanning(false);
  }, []);

  return {
    hasPermission: true, // App already has camera permission
    isScanning,
    isCameraActive: isFocused && isScanning,
    extractionResult,
    error,
    frameProcessor: frameProcessor.current,
    device,
    startScanning,
    stopScanning,
    resetScanner,
  };
}
