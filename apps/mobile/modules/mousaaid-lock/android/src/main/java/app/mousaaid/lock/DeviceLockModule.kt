package app.mousaaid.lock

import android.app.Activity
import android.app.KeyguardManager
import android.os.SystemClock
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

private const val CONFIRM_CREDENTIAL = 26137

class DeviceLockModule : Module() {
  private var pending: Promise? = null

  override fun definition() = ModuleDefinition {
    Name("MousaaidLock")

    Function("elapsed") { SystemClock.elapsedRealtime().toDouble() }

    AsyncFunction("unlock") { promise: Promise ->
      val activity = appContext.currentActivity
      if (activity == null) {
        promise.resolve("unavailable")
      } else activity.runOnUiThread {
        if (pending != null || activity.isFinishing || activity.isDestroyed) {
          promise.resolve("unavailable")
          return@runOnUiThread
        }
        try {
          val guard = activity.getSystemService(KeyguardManager::class.java)
          if (guard == null || !guard.isDeviceSecure) {
            promise.resolve("setup")
            return@runOnUiThread
          }
          // Only the OS handles PIN, pattern or password. No biometric fallback.
          @Suppress("DEPRECATION")
          val prompt = guard.createConfirmDeviceCredentialIntent("Mousaaid", null)
          if (prompt == null) {
            promise.resolve("unavailable")
            return@runOnUiThread
          }
          pending = promise
          @Suppress("DEPRECATION")
          activity.startActivityForResult(prompt, CONFIRM_CREDENTIAL)
        } catch (_: Exception) {
          pending = null
          promise.resolve("unavailable")
        }
      }
    }
    OnActivityResult { activity, (request, result) ->
      if (request != CONFIRM_CREDENTIAL) return@OnActivityResult
      val pendingRequest = pending ?: return@OnActivityResult
      pending = null
      val guard = activity.getSystemService(KeyguardManager::class.java)
      val allowed = result == Activity.RESULT_OK && guard != null && guard.isDeviceSecure && !guard.isDeviceLocked
      pendingRequest.resolve(if (allowed) "unlocked" else "cancelled")
    }
  }
}
