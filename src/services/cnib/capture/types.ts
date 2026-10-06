export interface CapturedCard {
  uri: string;
  width: number;
  height: number;
  source: 'scanner' | 'camera';
}

export class ScannerUnavailableError extends Error {
  constructor(message: string, public cause?: string) {
    super(message);
    this.name = 'ScannerUnavailableError';
  }
}
