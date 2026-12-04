package com.mammies.childmonitor.receiver

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import com.mammies.childmonitor.data.PreferencesManager
import com.mammies.childmonitor.service.LocationForegroundService

class BootReceiver : BroadcastReceiver() {

    companion object {
        private const val TAG = "ChildBootReceiver"
    }

    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action
        if (action == Intent.ACTION_BOOT_COMPLETED ||
            action == Intent.ACTION_MY_PACKAGE_REPLACED ||
            action == "android.intent.action.QUICKBOOT_POWERON"
        ) {
            val prefs = PreferencesManager(context)
            if (prefs.isMonitoringActive() && prefs.hasPairingCode()) {
                Log.i(TAG, "Device booted, restarting 15-min child location monitor service.")
                LocationForegroundService.start(context)
            }
        }
    }
}
