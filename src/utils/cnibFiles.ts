import RNFS from 'react-native-blob-util';

/**
 * Deletes a CNIB image file from local storage.
 * Handles file:// URIs and ignores "file not found" errors.
 * Never logs the URI to prevent leaking sensitive data.
 *
 * @param uri - The file URI (with or without file:// prefix)
 * @param reason - Optional reason for deletion (for debugging)
 */
export async function deleteCnibFile(uri: string | null | undefined, reason?: string): Promise<void> {
  if (!uri) {
    return;
  }

  try {
    // Remove file:// prefix if present
    const path = uri.startsWith('file://') ? uri.substring(7) : uri;

    // Delete the file
    await RNFS.fs.unlink(path);
    if (__DEV__ && reason) {
      console.log(`[deleteCnibFile] Deleted file, reason: ${reason}`);
    }
  } catch (error) {
    // Ignore "file not found" errors - file may have been already deleted
    // or never existed. Do not log the URI to prevent leaking sensitive data.
    const errorMessage = error instanceof Error ? error.message : String(error);
    if (errorMessage.includes('no such file') || errorMessage.includes('ENOENT')) {
      // File does not exist, silently ignore
      if (__DEV__ && reason) {
        console.log(`[deleteCnibFile] File not found (ENOENT), reason: ${reason}, error: ${errorMessage}`);
      }
      return;
    }
    // Log only the error type, not the URI or path
    console.warn('[deleteCnibFile] Failed to delete file:', errorMessage, reason ? `(reason: ${reason})` : '');
  }
}

/**
 * Purges all CNIB-related temporary files from the app's cache directories.
 * This should be called on app startup to clean up files from previous sessions.
 * Only targets files that the app creates for CNIB scanning (temp files, cache).
 * Does NOT empty the entire cache.
 */
export async function purgeCnibCache(): Promise<void> {
  try {
    // Get cache directory
    const cacheDir = RNFS.fs.dirs.CacheDir;

    // List all files in cache
    const files = await RNFS.fs.ls(cacheDir);

    // Delete files that match CNIB temp patterns
    // Pattern: temporary files from Vision Camera and ML Kit scanner
    // Common patterns: temp-*, *.tmp, Camera* (check actual patterns from uris)
    const cnibPatterns = [
      'temp-',           // Vision Camera temp files
      'IMG_',            // Camera images
      'cached-',         // Scanner cache
      'cnib-scanner-',   // Bounded output from the document scanner
      'VisionCamera_',   // Vision Camera fallback captures
      'rn_image_picker_lib_temp_', // Gallery picker cache copies
    ];

    for (const file of files) {
      const matchesPattern = cnibPatterns.some(pattern => file.startsWith(pattern));
      if (matchesPattern) {
        const filePath = `${cacheDir}/${file}`;
        try {
          await RNFS.fs.unlink(filePath);
        } catch (error) {
          // Ignore deletion errors
          const errorMessage = error instanceof Error ? error.message : String(error);
          if (!errorMessage.includes('no such file') && !errorMessage.includes('ENOENT')) {
            console.warn('[purgeCnibCache] Failed to delete file:', errorMessage);
          }
        }
      }
    }

    const imageCacheDir = `${cacheDir}/cnib`;
    try {
      const imageFiles = await RNFS.fs.ls(imageCacheDir);
      for (const file of imageFiles) {
        try {
          await RNFS.fs.unlink(`${imageCacheDir}/${file}`);
        } catch { /* Startup cleanup is best effort. */ }
      }
      await RNFS.fs.unlink(imageCacheDir);
    } catch { /* The folder is absent on a clean install. */ }
  } catch (error) {
    // Log only error type, not paths
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.warn('[purgeCnibCache] Failed to purge cache:', errorMessage);
  }
}
