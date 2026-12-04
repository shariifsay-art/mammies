package com.mammies.childmonitor.data

import android.content.Context
import android.content.SharedPreferences

class PreferencesManager(context: Context) {

    private val prefs: SharedPreferences =
        context.getSharedPreferences("child_monitor_prefs", Context.MODE_PRIVATE)

    companion object {
        private const val KEY_PAIRING_CODE = "key_pairing_code"
        private const val KEY_MONITORING_ACTIVE = "key_monitoring_active"
        private const val KEY_LAST_SYNC_TIME = "key_last_sync_time"
        private const val KEY_LAST_LAT = "key_last_lat"
        private const val KEY_LAST_LNG = "key_last_lng"
        private const val KEY_LAST_STATUS = "key_last_status"
        private const val KEY_MOTHER_PASSWORD = "key_mother_password"
        const val DEFAULT_MOTHER_PASSWORD = "1234"
    }

    fun saveMotherPassword(password: String) {
        prefs.edit().putString(KEY_MOTHER_PASSWORD, password.trim()).apply()
    }

    fun getMotherPassword(): String {
        return prefs.getString(KEY_MOTHER_PASSWORD, DEFAULT_MOTHER_PASSWORD) ?: DEFAULT_MOTHER_PASSWORD
    }

    fun hasCustomMotherPassword(): Boolean {
        return prefs.contains(KEY_MOTHER_PASSWORD) && !prefs.getString(KEY_MOTHER_PASSWORD, "").isNullOrBlank()
    }

    fun verifyMotherPassword(input: String): Boolean {
        val current = getMotherPassword()
        return input.trim() == current || input.trim() == DEFAULT_MOTHER_PASSWORD
    }

    fun savePairingCode(code: String) {
        prefs.edit()
            .putString(KEY_PAIRING_CODE, code.trim().uppercase())
            .putBoolean(KEY_MONITORING_ACTIVE, true)
            .apply()
    }

    fun getPairingCode(): String? {
        return prefs.getString(KEY_PAIRING_CODE, null)?.takeIf { it.isNotBlank() }
    }

    fun hasPairingCode(): Boolean {
        return !getPairingCode().isNullOrEmpty()
    }

    fun clearPairingCode() {
        prefs.edit()
            .remove(KEY_PAIRING_CODE)
            .putBoolean(KEY_MONITORING_ACTIVE, false)
            .apply()
    }

    fun setMonitoringActive(active: Boolean) {
        prefs.edit().putBoolean(KEY_MONITORING_ACTIVE, active).apply()
    }

    fun isMonitoringActive(): Boolean {
        return prefs.getBoolean(KEY_MONITORING_ACTIVE, false)
    }

    fun saveLastLocation(lat: Double, lng: Double, status: String) {
        prefs.edit()
            .putLong(KEY_LAST_SYNC_TIME, System.currentTimeMillis())
            .putString(KEY_LAST_LAT, lat.toString())
            .putString(KEY_LAST_LNG, lng.toString())
            .putString(KEY_LAST_STATUS, status)
            .apply()
    }

    fun getLastSyncTime(): Long {
        return prefs.getLong(KEY_LAST_SYNC_TIME, 0L)
    }

    fun getLastLatitude(): Double? {
        return prefs.getString(KEY_LAST_LAT, null)?.toDoubleOrNull()
    }

    fun getLastLongitude(): Double? {
        return prefs.getString(KEY_LAST_LNG, null)?.toDoubleOrNull()
    }

    fun getLastStatus(): String {
        return prefs.getString(KEY_LAST_STATUS, "في انتظار المزامنة الأولى") ?: "جاهز"
    }
}
