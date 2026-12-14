package com.mobitrace

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.net.Uri
import android.os.Build
import android.graphics.ImageDecoder
import android.media.ExifInterface
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.io.IOException
import java.io.InputStream
import java.util.UUID

class CnibImageModule(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
  override fun getName() = "CnibImage"

  @ReactMethod
  fun prepare(uriString: String, maxSide: Int, promise: Promise) {
    var bitmap: Bitmap? = null
    var oriented: Bitmap? = null
    var thumb: Bitmap? = null
    var fullPath: String? = null
    var thumbPath: String? = null
    var stage = "validate input"
    try {
      require(maxSide in 320..4096) { "Taille de réduction invalide" }
      val uri = Uri.parse(uriString)
      val resolver = context.contentResolver
      val mime = try {
        resolver.getType(uri)?.lowercase()
      } catch (error: Exception) {
        android.util.Log.w("CnibImageModule", "Could not read image MIME type; detecting format from image data", error)
        null
      }
      if (mime != null && mime !in setOf("image/jpeg", "image/png", "image/webp", "image/heic", "image/heif")) {
        throw IOException("Format d'image non pris en charge")
      }

      if (Build.VERSION.SDK_INT >= 28) {
        stage = "decode image with ImageDecoder"
        val source = ImageDecoder.createSource(resolver, uri)
        bitmap = ImageDecoder.decodeBitmap(source) { decoder, info, _ ->
          val scale = minOf(1.0, maxSide.toDouble() / maxOf(info.size.width, info.size.height))
          decoder.setTargetSize((info.size.width * scale).toInt().coerceAtLeast(1), (info.size.height * scale).toInt().coerceAtLeast(1))
          decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
        }
      } else {
        if (mime in setOf("image/heic", "image/heif")) {
          throw IOException("Le format HEIC/HEIF n'est pas pris en charge sur cette version d'Android")
        }
        stage = "read image dimensions"
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        val boundsStream = openImageInputStream(uri)
          ?: throw IOException("Image illisible: impossible d'ouvrir le flux (${uri.scheme ?: "sans schéma"})")
        boundsStream.use { BitmapFactory.decodeStream(it, null, bounds) }
        if (bounds.outWidth <= 0 || bounds.outHeight <= 0) {
          throw IOException("Image illisible: format ou encodage non reconnu")
        }
        if (mime in setOf("image/heic", "image/heif") || bounds.outMimeType?.contains("heif") == true) {
          throw IOException("Le format HEIC/HEIF n'est pas pris en charge sur cette version d'Android")
        }
        var sample = 1
        while (maxOf(bounds.outWidth, bounds.outHeight) / (sample * 2) >= maxSide) sample *= 2
        val options = BitmapFactory.Options().apply {
          inSampleSize = sample
          inPreferredConfig = Bitmap.Config.RGB_565
        }
        stage = "decode image"
        val imageStream = openImageInputStream(uri)
          ?: throw IOException("Image illisible: impossible d'ouvrir le flux (${uri.scheme ?: "sans schéma"})")
        bitmap = imageStream.use { BitmapFactory.decodeStream(it, null, options) }
          ?: throw IOException("Image illisible: échec du décodage BitmapFactory")
        stage = "read EXIF orientation"
        val orientation = try {
          val exif = if (uri.scheme == "file" && uri.path != null) {
            ExifInterface(uri.path!!)
          } else {
            openImageInputStream(uri)?.use { ExifInterface(it) }
          }
          exif?.getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)
            ?: ExifInterface.ORIENTATION_NORMAL
        } catch (error: IOException) {
          android.util.Log.w("CnibImageModule", "Could not read EXIF orientation; using normal orientation", error)
          ExifInterface.ORIENTATION_NORMAL
        }
        val matrix = orientationMatrix(orientation)
        if (!matrix.isIdentity) {
          stage = "apply image orientation"
          oriented = Bitmap.createBitmap(bitmap!!, 0, 0, bitmap!!.width, bitmap!!.height, matrix, true)
          bitmap!!.recycle()
          bitmap = oriented
          oriented = null
        }
        val scale = minOf(1.0, maxSide.toDouble() / maxOf(bitmap!!.width, bitmap!!.height))
        if (scale < 1.0) {
          stage = "resize image"
          val scaled = Bitmap.createScaledBitmap(bitmap!!, (bitmap!!.width * scale).toInt().coerceAtLeast(1), (bitmap!!.height * scale).toInt().coerceAtLeast(1), true)
          if (scaled !== bitmap) bitmap!!.recycle()
          bitmap = scaled
        }
      }

      stage = "write prepared image"
      val cache = File(context.cacheDir, "cnib").apply { mkdirs() }
      val fullFile = File(cache, "cnib-${UUID.randomUUID()}.jpg")
      fullPath = fullFile.absolutePath
      FileOutputStream(fullFile).use { bitmap!!.compress(Bitmap.CompressFormat.JPEG, 88, it) }
      stage = "write thumbnail"
      val thumbScale = minOf(1.0, 360.0 / maxOf(bitmap!!.width, bitmap!!.height))
      thumb = Bitmap.createScaledBitmap(bitmap!!, (bitmap!!.width * thumbScale).toInt().coerceAtLeast(1), (bitmap!!.height * thumbScale).toInt().coerceAtLeast(1), true)
      val thumbFile = File(cache, "cnib-thumb-${UUID.randomUUID()}.jpg")
      thumbPath = thumbFile.absolutePath
      FileOutputStream(thumbFile).use { thumb!!.compress(Bitmap.CompressFormat.JPEG, 78, it) }
      promise.resolve(Arguments.createMap().apply {
        putString("uri", Uri.fromFile(File(fullPath!!)).toString())
        putString("thumbnailUri", Uri.fromFile(File(thumbPath!!)).toString())
      })
    } catch (error: OutOfMemoryError) {
      fullPath?.let { File(it).delete() }; thumbPath?.let { File(it).delete() }
      promise.reject("CNIB_IMAGE_MEMORY", "Mémoire insuffisante pour préparer cette image. Essayez une image plus petite.")
    } catch (error: Exception) {
      fullPath?.let { File(it).delete() }; thumbPath?.let { File(it).delete() }
      android.util.Log.e("CnibImageModule", "prepare failed at stage '$stage' for URI: $uriString", error)
      android.util.Log.e("CnibImageModule", "Error message: ${error.message}")
      android.util.Log.e("CnibImageModule", "Error stack: ${error.stackTraceToString()}")
      promise.reject("CNIB_IMAGE_PREPARE", error.message ?: "Image illisible ou format non pris en charge", error)
    } finally {
      bitmap?.recycle(); oriented?.recycle(); thumb?.recycle()
    }
  }

  @ReactMethod
  fun delete(uriString: String, promise: Promise) {
    try {
      val uri = Uri.parse(uriString)
      val path = uri.path ?: throw IOException("URI invalide")
      val file = File(path).canonicalFile
      val cache = File(context.cacheDir, "cnib").canonicalFile
      if (file.parentFile != cache) throw IOException("Fichier temporaire non autorisé")
      if (file.exists() && !file.delete()) throw IOException("Suppression impossible")
      promise.resolve(true)
    } catch (error: Exception) { promise.reject("CNIB_IMAGE_DELETE", "Suppression du fichier temporaire impossible", error) }
  }

  private fun orientationMatrix(value: Int) = Matrix().apply {
    when (value) {
      ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> setScale(-1f, 1f)
      ExifInterface.ORIENTATION_ROTATE_180 -> setRotate(180f)
      ExifInterface.ORIENTATION_FLIP_VERTICAL -> setScale(1f, -1f)
      ExifInterface.ORIENTATION_TRANSPOSE -> { setRotate(90f); postScale(-1f, 1f) }
      ExifInterface.ORIENTATION_ROTATE_90 -> setRotate(90f)
      ExifInterface.ORIENTATION_TRANSVERSE -> { setRotate(270f); postScale(-1f, 1f) }
      ExifInterface.ORIENTATION_ROTATE_270 -> setRotate(270f)
    }
  }

  private fun openImageInputStream(uri: Uri): InputStream? {
    return if (uri.scheme == "file") {
      val path = uri.path ?: throw IOException("URI de fichier sans chemin")
      val file = File(path)
      if (!file.isFile || !file.canRead()) {
        throw IOException("Fichier image absent ou inaccessible")
      }
      FileInputStream(file)
    } else {
      context.contentResolver.openInputStream(uri)
    }
  }
}
