import { NativeModules, Platform, Image } from 'react-native';
import RNFS from 'react-native-blob-util';

const CNIB_DIAG_ENABLED = __DEV__;

interface NativeDiagnosticsModule {
  getProcessPssKb?: () => Promise<number>;
}

const nativeDiagnostics = NativeModules.CnibDiagnostics as
  | NativeDiagnosticsModule
  | undefined;

export function createCnibScanId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function logCnibDiagnosticEvent(
  scanId: string,
  event: string,
  fields: Record<string, unknown> = {},
): void {
  if (CNIB_DIAG_ENABLED) log(scanId, event, fields);
}

async function getPssKb(): Promise<number | null> {
  if (Platform.OS !== 'android' || !nativeDiagnostics?.getProcessPssKb) {
    return null;
  }
  try {
    return await nativeDiagnostics.getProcessPssKb();
  } catch {
    return null;
  }
}

function log(scanId: string, event: string, fields: Record<string, unknown>) {
  if (!CNIB_DIAG_ENABLED) return;
  console.info(`[CNIB-DIAG] ${JSON.stringify({ scanId, event, ...fields })}`);
}

export async function runCnibDiagnosticStage<T>(
  scanId: string,
  stage: string,
  action: () => Promise<T>,
): Promise<T> {
  if (!CNIB_DIAG_ENABLED) return action();

  const startedAt = Date.now();
  const memoryBeforePssKb = await getPssKb();
  log(scanId, 'stage_start', { stage, memoryBeforePssKb });

  try {
    const result = await action();
    log(scanId, 'stage_end', {
      stage,
      durationMs: Date.now() - startedAt,
      memoryAfterPssKb: await getPssKb(),
      outcome: 'ok',
    });
    return result;
  } catch (error) {
    log(scanId, 'stage_end', {
      stage,
      durationMs: Date.now() - startedAt,
      memoryAfterPssKb: await getPssKb(),
      outcome: 'error',
      errorType: error instanceof Error ? error.name : 'UnknownError',
      errorMessage: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
}

export async function logCnibImageMetadata(
  scanId: string,
  stage: string,
  uri: string,
): Promise<void> {
  if (!CNIB_DIAG_ENABLED) return;

  const scheme = uri.match(/^([a-z][a-z0-9+.-]*):/i)?.[1]?.toLowerCase() ?? 'relative';
  let sizeBytes: number | null = null;
  let dimensions: { width: number; height: number } | null = null;

  try {
    const path = uri.startsWith('file://') ? uri.slice(7) : uri;
    const stat = await RNFS.fs.stat(path);
    sizeBytes = Number(stat.size) || null;
  } catch {
    // Some URI providers do not expose a stat-able filesystem path.
  }

  try {
    dimensions = await new Promise((resolve, reject) => {
      Image.getSize(uri, (width, height) => resolve({ width, height }), reject);
    });
  } catch {
    // Dimensions are best-effort diagnostics and never affect the scan.
  }

  log(scanId, 'image_metadata', { stage, uriScheme: scheme, sizeBytes, dimensions });
}
