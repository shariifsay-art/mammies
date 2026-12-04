package com.mammies.kidssafety

import android.content.Context
import com.google.firebase.FirebaseApp
import com.google.firebase.firestore.FirebaseFirestore

object MammiesConstants {
    // Must match firebase-applet-config.json firestoreDatabaseId
    const val FIRESTORE_DB_ID = "ai-studio-a9d71f5e-1119-49f9-a9fd-4073fa2ecfc4"
    const val PREFS_NAME = "mammies_kids_prefs"
    const val KEY_CHILD_DOC_ID = "child_doc_id"
    const val KEY_IS_LOCKED = "is_locked"
    const val KEY_BLOCKED_APPS = "blocked_apps"

    val APP_ID_TO_ANDROID_PACKAGE = mapOf(
        "youtube" to "com.google.android.youtube",
        "tiktok" to "com.zhiliaoapp.musically",
        "roblox" to "com.roblox.client",
        "instagram" to "com.instagram.android",
        "browser" to "com.android.chrome"
    )

    fun firestore(): FirebaseFirestore {
        return FirebaseFirestore.getInstance(FirebaseApp.getInstance(), FIRESTORE_DB_ID)
    }

    fun saveBlockedApps(context: Context, ids: List<String>) {
        val packages = ids.mapNotNull { APP_ID_TO_ANDROID_PACKAGE[it] ?: it }.toSet()
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putStringSet(KEY_BLOCKED_APPS, packages)
            .apply()
    }

    fun getBlockedPackages(context: Context): Set<String> {
        return context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getStringSet(KEY_BLOCKED_APPS, emptySet())
            ?: emptySet()
    }

    fun setScreenLocked(context: Context, locked: Boolean) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putBoolean(KEY_IS_LOCKED, locked)
            .apply()
    }

    fun isScreenLocked(context: Context): Boolean {
        return context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getBoolean(KEY_IS_LOCKED, false)
    }

    fun saveChildDocId(context: Context, docId: String) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_CHILD_DOC_ID, docId)
            .apply()
    }

    fun getChildDocId(context: Context): String? {
        return context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString(KEY_CHILD_DOC_ID, null)
    }
}
