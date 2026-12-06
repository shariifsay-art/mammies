package com.mammies.kidssafety

import android.content.Context
import com.google.firebase.FirebaseApp
import com.google.firebase.firestore.FirebaseFirestore
import java.security.MessageDigest

object MammiesConstants {
    // Must match firebase-applet-config.json firestoreDatabaseId
    const val FIRESTORE_DB_ID = "ai-studio-a9d71f5e-1119-49f9-a9fd-4073fa2ecfc4"
    const val PRODUCTION_WEB_URL = "https://mammies-4iq7.vercel.app"

    const val PREFS_NAME = "mammies_kids_prefs"
    const val KEY_APP_MODE = "app_mode" // "mom" | "child"
    const val KEY_CHILD_DOC_ID = "child_doc_id"
    const val KEY_PAIRING_CODE = "pairing_code"
    const val KEY_CHILD_NAME = "child_name"
    const val KEY_MOTHER_PIN_HASH = "mother_pin_hash"
    const val KEY_IS_LOCKED = "is_locked"
    const val KEY_APP_LOCK_ACTIVE = "app_lock_active"
    const val KEY_ALLOWED_MINUTES = "allowed_minutes"
    const val KEY_USED_MINUTES = "used_minutes"
    const val KEY_BLOCKED_APPS = "blocked_apps"
    const val KEY_LAST_TELEMETRY = "last_telemetry"
    const val KEY_GRACE_UNTIL_MS = "mother_grace_until_ms"

    val APP_ID_TO_ANDROID_PACKAGE = mapOf(
        "youtube" to "com.google.android.youtube",
        "tiktok" to "com.zhiliaoapp.musically",
        "roblox" to "com.roblox.client",
        "instagram" to "com.instagram.android",
        "browser" to "com.android.chrome"
    )

    fun firestore(): FirebaseFirestore {
        return try {
            FirebaseFirestore.getInstance(FirebaseApp.getInstance(), FIRESTORE_DB_ID)
        } catch (_: Exception) {
            FirebaseFirestore.getInstance()
        }
    }

    private fun prefs(context: Context) =
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun saveAppMode(context: Context, mode: String?) {
        prefs(context).edit().apply {
            if (mode == null) remove(KEY_APP_MODE) else putString(KEY_APP_MODE, mode)
        }.apply()
    }

    fun getAppMode(context: Context): String? = prefs(context).getString(KEY_APP_MODE, null)

    fun saveMotherPin(context: Context, pin: String) {
        val clean = pin.trim()
        if (clean.length < 4) return
        prefs(context).edit().putString(KEY_MOTHER_PIN_HASH, sha256(clean)).apply()
    }

    fun hasMotherPin(context: Context): Boolean =
        !prefs(context).getString(KEY_MOTHER_PIN_HASH, null).isNullOrBlank()

    fun verifyMotherPin(context: Context, candidate: String): Boolean {
        val stored = prefs(context).getString(KEY_MOTHER_PIN_HASH, null) ?: return false
        return stored == sha256(candidate.trim())
    }

    private fun sha256(input: String): String {
        val bytes = MessageDigest.getInstance("SHA-256").digest(input.toByteArray(Charsets.UTF_8))
        return bytes.joinToString("") { "%02x".format(it) }
    }

    fun grantTemporaryUnlockGrace(context: Context, durationMs: Long = 90_000L) {
        prefs(context).edit().putLong(KEY_GRACE_UNTIL_MS, System.currentTimeMillis() + durationMs).apply()
    }

    fun isInMotherGraceWindow(context: Context): Boolean {
        val until = prefs(context).getLong(KEY_GRACE_UNTIL_MS, 0L)
        return System.currentTimeMillis() < until
    }

    fun saveBlockedApps(context: Context, ids: List<String>) {
        val packages = ids.mapNotNull { APP_ID_TO_ANDROID_PACKAGE[it] ?: it }.toSet()
        prefs(context).edit().putStringSet(KEY_BLOCKED_APPS, packages).apply()
    }

    fun getBlockedPackages(context: Context): Set<String> {
        return prefs(context).getStringSet(KEY_BLOCKED_APPS, emptySet()) ?: emptySet()
    }

    fun setScreenLocked(context: Context, locked: Boolean) {
        prefs(context).edit().putBoolean(KEY_IS_LOCKED, locked).apply()
    }

    fun isScreenLocked(context: Context): Boolean {
        return prefs(context).getBoolean(KEY_IS_LOCKED, false)
    }

    fun setAppLockActive(context: Context, active: Boolean) {
        prefs(context).edit().putBoolean(KEY_APP_LOCK_ACTIVE, active).apply()
    }

    fun isAppLockActive(context: Context): Boolean {
        return prefs(context).getBoolean(KEY_APP_LOCK_ACTIVE, false)
    }

    fun setAllowedMinutes(context: Context, minutes: Int) {
        prefs(context).edit().putInt(KEY_ALLOWED_MINUTES, minutes.coerceAtLeast(0)).apply()
    }

    fun getAllowedMinutes(context: Context): Int {
        return prefs(context).getInt(KEY_ALLOWED_MINUTES, 120)
    }

    fun setUsedMinutes(context: Context, minutes: Int) {
        prefs(context).edit().putInt(KEY_USED_MINUTES, minutes.coerceAtLeast(0)).apply()
    }

    fun getUsedMinutes(context: Context): Int {
        return prefs(context).getInt(KEY_USED_MINUTES, 0)
    }

    fun isScreenTimeExceeded(context: Context): Boolean {
        val allowed = getAllowedMinutes(context)
        val used = getUsedMinutes(context)
        return allowed in 1..used
    }

    fun saveChildSession(context: Context, docId: String, pairingCode: String, childName: String) {
        prefs(context).edit()
            .putString(KEY_CHILD_DOC_ID, docId)
            .putString(KEY_PAIRING_CODE, pairingCode.trim().uppercase())
            .putString(KEY_CHILD_NAME, childName.trim())
            .apply()
    }

    fun clearChildSession(context: Context) {
        prefs(context).edit()
            .remove(KEY_CHILD_DOC_ID)
            .remove(KEY_PAIRING_CODE)
            .remove(KEY_CHILD_NAME)
            .putBoolean(KEY_IS_LOCKED, false)
            .putBoolean(KEY_APP_LOCK_ACTIVE, false)
            .apply()
    }

    fun saveChildDocId(context: Context, docId: String) {
        prefs(context).edit().putString(KEY_CHILD_DOC_ID, docId).apply()
    }

    fun getChildDocId(context: Context): String? = prefs(context).getString(KEY_CHILD_DOC_ID, null)

    fun getPairingCode(context: Context): String? = prefs(context).getString(KEY_PAIRING_CODE, null)

    fun getChildName(context: Context): String = prefs(context).getString(KEY_CHILD_NAME, null) ?: "طفلي"

    fun saveLastTelemetry(context: Context, summary: String) {
        prefs(context).edit().putString(KEY_LAST_TELEMETRY, summary).apply()
    }

    fun getLastTelemetry(context: Context): String {
        return prefs(context).getString(KEY_LAST_TELEMETRY, "الحماية النشطة تعمل في الخلفية") ?: ""
    }
}
