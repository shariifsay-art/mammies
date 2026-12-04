package com.mammies.kidssafety

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.os.BatteryManager
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import com.google.android.gms.location.LocationServices
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.ListenerRegistration

class LocationForegroundService : Service() {

    private var docListener: ListenerRegistration? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        startForeground(101, buildNotification())
        syncLocationAndBatteryOnce(applicationContext)
        startListeningToPolicyChanges()
        return START_STICKY
    }

    private fun startListeningToPolicyChanges() {
        val childDocId = MammiesConstants.getChildDocId(applicationContext) ?: return
        docListener?.remove()
        docListener = MammiesConstants.firestore()
            .collection("children")
            .document(childDocId)
            .addSnapshotListener { snap, _ ->
                if (snap == null || !snap.exists()) return@addSnapshotListener
                val isLocked = snap.getBoolean("isLocked") ?: false
                MammiesConstants.setScreenLocked(applicationContext, isLocked)

                @Suppress("UNCHECKED_CAST")
                val blocked = snap.get("blockedApps") as? List<String> ?: emptyList()
                MammiesConstants.saveBlockedApps(applicationContext, blocked)

                if (isLocked) {
                    val dpm = getSystemService(Context.DEVICE_POLICY_SERVICE) as DevicePolicyManager
                    val admin = ComponentName(this, MammiesDeviceAdminReceiver::class.java)
                    if (dpm.isAdminActive(admin)) {
                        dpm.lockNow()
                    }
                }
            }
    }

    private fun buildNotification(): Notification {
        val channelId = "mammies_child_protection"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                channelId,
                "حماية ماميز النشطة",
                NotificationManager.IMPORTANCE_LOW
            )
            val nm = getSystemService(NotificationManager::class.java)
            nm.createNotificationChannel(channel)
        }
        return NotificationCompat.Builder(this, channelId)
            .setContentTitle("ماميز · الحماية الأسرية مفعّلة")
            .setContentText("هذا الجهاز محمي ومتصل بهاتف ماما.")
            .setSmallIcon(android.R.drawable.ic_lock_idle_lock)
            .setOngoing(true)
            .build()
    }

    override fun onDestroy() {
        docListener?.remove()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    companion object {
        fun triggerImmediateSync(context: Context) {
            syncLocationAndBatteryOnce(context)
        }

        private fun syncLocationAndBatteryOnce(context: Context) {
            val childDocId = MammiesConstants.getChildDocId(context) ?: return
            val batteryStatus = context.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
            val level = batteryStatus?.getIntExtra(BatteryManager.EXTRA_LEVEL, 80) ?: 80
            val scale = batteryStatus?.getIntExtra(BatteryManager.EXTRA_SCALE, 100) ?: 100
            val batteryPct = ((level * 100f) / scale).toInt().coerceIn(0, 100)
            val status = batteryStatus?.getIntExtra(BatteryManager.EXTRA_STATUS, -1) ?: -1
            val isCharging = status == BatteryManager.BATTERY_STATUS_CHARGING ||
                status == BatteryManager.BATTERY_STATUS_FULL

            val hasLocationPerm = ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.ACCESS_FINE_LOCATION
            ) == PackageManager.PERMISSION_GRANTED

            if (!hasLocationPerm) {
                MammiesConstants.firestore().collection("children").document(childDocId)
                    .update(
                        mapOf(
                            "battery" to batteryPct,
                            "isCharging" to isCharging,
                            "isOnline" to true,
                            "updatedAt" to FieldValue.serverTimestamp()
                        )
                    )
                return
            }

            val fused = LocationServices.getFusedLocationProviderClient(context)
            fused.lastLocation.addOnSuccessListener { loc ->
                val updates = mutableMapOf<String, Any>(
                    "battery" to batteryPct,
                    "isCharging" to isCharging,
                    "isOnline" to true,
                    "updatedAt" to FieldValue.serverTimestamp()
                )
                if (loc != null) {
                    updates["lat"] = loc.latitude
                    updates["lng"] = loc.longitude
                    updates["locationName"] = "GPS أندرويد مباشر (${String.format("%.4f", loc.latitude)}, ${String.format("%.4f", loc.longitude)})"
                }
                MammiesConstants.firestore().collection("children").document(childDocId).update(updates)
            }
        }
    }
}
