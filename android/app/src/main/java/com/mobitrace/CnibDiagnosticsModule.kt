package com.mobitrace

import android.os.Debug
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class CnibDiagnosticsModule(context: ReactApplicationContext) :
  ReactContextBaseJavaModule(context) {

  override fun getName(): String = "CnibDiagnostics"

  @ReactMethod
  fun getProcessPssKb(promise: Promise) {
    try {
      promise.resolve(Debug.getPss().toDouble())
    } catch (error: Exception) {
      promise.reject("CNIB_DIAGNOSTICS_MEMORY", "Unable to read process memory", error)
    }
  }
}
