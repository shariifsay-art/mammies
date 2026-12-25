package com.mammies.kidssafety

import android.Manifest
import android.annotation.SuppressLint
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.media.RingtoneManager
import android.os.BatteryManager
import android.os.Build
import android.os.IBinder
import android.os.Looper
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import com.google.android.gms.location.FusedLocationProviderClient
import com.google.android.gms.location.LocationCallback
import com.google.android.gms.location.LocationRequest
import com.google.android.gms.location.LocationResult
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.ListenerRegistration
import com.google.firebase.firestore.SetOptions
import java.util.Locale

class LocationForegroundService : Service() {

    private var docListener: ListenerRegistration? = null
    private var commandsListener: ListenerRegistration? = null
    private var fusedLocationClient: FusedLocationProviderClient? = null
    private var fallbackLocationManager: LocationManager? = null

    private val locationCallback = object : LocationCallback() {
        override fun onLocationResult(result: LocationResult) {
            val location = result.lastLocation ?: return
            syncTelemetryAndLocation(applicationContext, location)
        }
    }

    private val fallbackLocationListener = LocationListener { location ->
        syncTelemetryAndLocation(applicationContext, location)
    }

    override fun onCreate() {
        super.onCreate()
        fusedLocationClient = try {
            LocationServices.getFusedLocationProviderClient(this)
        } catch (_: Exception) {
            null
        }
        fallbackLocationManager = getSystemService(Context.LOCATION_SERVICE) as? LocationManager
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        startAsForeground()
        if (intent?.action == ACTION_FORCE_SYNC) {
            requestImmediateLocationAndSync()
        } else {
            startPeriodicLocationUpdates()
            requestImmediateLocationAndSync()
            startListeningToPolicyChanges()
            startListeningToRemoteCommands()
        }
        return START_STICKY
    }

    private fun startAsForeground() {
        val notification = buildNotification("حماية الطفل تعمل في الخلفية · متصل بهاتف ماما")
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                NOTIFICATION_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION
            )
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }
    }

    @SuppressLint("MissingPermission")
    private fun startPeriodicLocationUpdates() {
        val hasPerm = ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.ACCESS_FINE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
        if (!hasPerm) return

        val req = LocationRequest.Builder(
            Priority.PRIORITY_HIGH_ACCURACY,
            INTERVAL_15_MINUTES_MS
        ).apply {
            setMinUpdateIntervalMillis(FASTEST_INTERVAL_MS)
            setWaitForAccurateLocation(false)
        }.build()

        val client = fusedLocationClient
        if (client != null) {
            try {
                client.requestLocationUpdates(req, locationCallback, Looper.getMainLooper())
                    .addOnFailureListener { startFallbackLocationUpdates() }
                return
            } catch (_: Exception) {
            }
        }
        startFallbackLocationUpdates()
    }

    @SuppressLint("MissingPermission")
    private fun startFallbackLocationUpdates() {
        val lm = fallbackLocationManager ?: return
        try {
            if (lm.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
                lm.requestLocationUpdates(
                    LocationManager.GPS_PROVIDER,
                    INTERVAL_15_MINUTES_MS,
                    50f,
                    fallbackLocationListener,
                    Looper.getMainLooper()
                )
            } else if (lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) {
                lm.requestLocationUpdates(
                    LocationManager.NETWORK_PROVIDER,
                    INTERVAL_15_MINUTES_MS,
                    50f,
                    fallbackLocationListener,
                    Looper.getMainLooper()
                )
            }
        } catch (_: Exception) {
        }
    }

    @SuppressLint("MissingPermission")
    private fun requestImmediateLocationAndSync() {
        val hasPerm = ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.ACCESS_FINE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
        if (!hasPerm) {
            syncTelemetryAndLocation(applicationContext, null)
            return
        }

        val client = fusedLocationClient
        if (client != null) {
            try {
                client.getCurrentLocation(Priority.PRIORITY_HIGH_ACCURACY, null)
                    .addOnSuccessListener { loc ->
                        if (loc != null) {
                            syncTelemetryAndLocation(applicationContext, loc)
                        } else {
                            client.lastLocation
                                .addOnSuccessListener { lastLoc ->
                                    syncTelemetryAndLocation(applicationContext, lastLoc ?: readFallbackLastLocation())
                                }
                                .addOnFailureListener {
                                    syncTelemetryAndLocation(applicationContext, readFallbackLastLocation())
                                }
                        }
                    }
                    .addOnFailureListener {
                        syncTelemetryAndLocation(applicationContext, readFallbackLastLocation())
                    }
                return
            } catch (_: Exception) {
            }
        }
        syncTelemetryAndLocation(applicationContext, readFallbackLastLocation())
    }

    @SuppressLint("MissingPermission")
    private fun readFallbackLastLocation(): Location? {
        val lm = fallbackLocationManager ?: return null
        return try {
            lm.getLastKnownLocation(LocationManager.GPS_PROVIDER)
                ?: lm.getLastKnownLocation(LocationManager.NETWORK_PROVIDER)
        } catch (_: Exception) {
            null
        }
    }

    private fun startListeningToPolicyChanges() {
        val childDocId = MammiesConstants.getChildDocId(applicationContext) ?: return
        docListener?.remove()
        docListener = MammiesConstants.firestore()
            .collection("children")
            .document(childDocId)
            .addSnapshotListener { snap, _ ->
                if (MammiesConstants.getAppMode(applicationContext) != "child") return@addSnapshotListener
                if (snap == null || !snap.exists()) return@addSnapshotListener
                val isLocked = snap.getBoolean("isLocked") ?: false
                val appLockActive = snap.getBoolean("appLockActive") ?: false
                val allowedMinutes = (snap.getLong("allowedMinutes") ?: 120L).toInt()

                MammiesConstants.setScreenLocked(applicationContext, isLocked)
                MammiesConstants.setAppLockActive(applicationContext, appLockActive)
                MammiesConstants.setAllowedMinutes(applicationContext, allowedMinutes)

                @Suppress("UNCHECKED_CAST")
                val blocked = snap.get("blockedApps") as? List<String> ?: emptyList()
                MammiesConstants.saveBlockedApps(applicationContext, blocked)

                if ((isLocked || appLockActive || MammiesConstants.isScreenTimeExceeded(applicationContext)) &&
                    !MammiesConstants.isInMotherGraceWindow(applicationContext)
                ) {
                    enforceLockNow(isLocked)
                }
            }
    }

    private fun startListeningToRemoteCommands() {
        val childDocId = MammiesConstants.getChildDocId(applicationContext) ?: return
        val currentUid = FirebaseAuth.getInstance().currentUser?.uid ?: return
        commandsListener?.remove()
        commandsListener = MammiesConstants.firestore()
            .collection("children")
            .document(childDocId)
            .collection("commands")
            .whereEqualTo("childUid", currentUid)
            .addSnapshotListener { snaps, _ ->
                if (MammiesConstants.getAppMode(applicationContext) != "child") return@addSnapshotListener
                if (snaps == null || snaps.isEmpty) return@addSnapshotListener
                for (doc in snaps.documents) {
                    val status = doc.getString("status") ?: continue
                    if (status != "queued" && status != "dispatched") continue
                    val cmdType = doc.getString("commandType") ?: continue
                    val targetValue = doc.getString("targetValue") ?: ""
                    executeCommand(applicationContext, cmdType, targetValue)
                    doc.reference.update(
                        mapOf(
                            "status" to "acknowledged",
                            "updatedAt" to FieldValue.serverTimestamp()
                        )
                    )
                }
            }
    }

    private fun enforceLockNow(hardLock: Boolean) {
        if (hardLock) {
            val dpm = getSystemService(Context.DEVICE_POLICY_SERVICE) as DevicePolicyManager
            val admin = ComponentName(this, MammiesDeviceAdminReceiver::class.java)
            if (dpm.isAdminActive(admin)) {
                dpm.lockNow()
            }
        }
        val lockIntent = Intent(applicationContext, LockScreenActivity::class.java).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        }
        startActivity(lockIntent)
    }

    private fun buildNotification(statusText: String): Notification {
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
        val tapIntent = Intent(this, MainActivity::class.java)
        val pendingTap = PendingIntent.getActivity(
            this,
            0,
            tapIntent,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        return NotificationCompat.Builder(this, channelId)
            .setContentTitle("ماميز · الحماية الأسرية مفعّلة")
            .setContentText(statusText)
            .setSmallIcon(android.R.drawable.ic_lock_idle_lock)
            .setContentIntent(pendingTap)
            .setOngoing(true)
            .build()
    }

    override fun onDestroy() {
        try {
            fusedLocationClient?.removeLocationUpdates(locationCallback)
        } catch (_: Exception) {
        }
        try {
            fallbackLocationManager?.removeUpdates(fallbackLocationListener)
        } catch (_: Exception) {
        }
        docListener?.remove()
        commandsListener?.remove()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    companion object {
        private const val NOTIFICATION_ID = 101
        private const val ACTION_FORCE_SYNC = "com.mammies.kidssafety.FORCE_SYNC"
        private const val INTERVAL_15_MINUTES_MS = 15 * 60 * 1000L
        private const val FASTEST_INTERVAL_MS = 5 * 60 * 1000L

        fun triggerImmediateSync(context: Context) {
            val intent = Intent(context, LocationForegroundService::class.java).apply {
                action = ACTION_FORCE_SYNC
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }

        fun executeCommand(context: Context, commandType: String, targetValue: String) {
            if (MammiesConstants.getAppMode(context) != "child") return
            when (commandType) {
                "LOCK_SCREEN" -> {
                    MammiesConstants.setScreenLocked(context, true)
                    val dpm = context.getSystemService(Context.DEVICE_POLICY_SERVICE) as DevicePolicyManager
                    val admin = ComponentName(context, MammiesDeviceAdminReceiver::class.java)
                    if (dpm.isAdminActive(admin)) {
                        dpm.lockNow()
                    }
                    context.startActivity(Intent(context, LockScreenActivity::class.java).apply {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
                    })
                }
                "UNLOCK_SCREEN" -> {
                    MammiesConstants.setScreenLocked(context, false)
                    MammiesConstants.setAppLockActive(context, false)
                }
                "SET_TIME_LIMIT" -> {
                    val mins = targetValue.toIntOrNull()
                    if (mins != null) {
                        MammiesConstants.setAllowedMinutes(context, mins.coerceIn(0, 1440))
                    }
                }
                "BLOCK_APPS" -> {
                    when (targetValue.trim()) {
                        "app_lock_active" -> MammiesConstants.setAppLockActive(context, true)
                        "app_lock_inactive" -> MammiesConstants.setAppLockActive(context, false)
                        "none", "" -> MammiesConstants.saveBlockedApps(context, emptyList())
                        else -> {
                            val ids = targetValue.split(",").map { it.trim() }.filter { it.isNotEmpty() }
                            MammiesConstants.saveBlockedApps(context, ids)
                        }
                    }
                }
                "RING_ALARM" -> {
                    try {
                        val uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
                            ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
                        val ringtone = RingtoneManager.getRingtone(context, uri)
                        ringtone?.play()
                    } catch (_: Exception) {
                    }
                }
                "REQUEST_LOCATION" -> {
                    triggerImmediateSync(context)
                }
            }
        }

        fun syncTelemetryAndLocation(context: Context, location: Location?) {
            if (MammiesConstants.getAppMode(context) != "child") return
            if (FirebaseAuth.getInstance().currentUser == null) return
            val childDocId = MammiesConstants.getChildDocId(context) ?: return
            val pairingCode = MammiesConstants.getPairingCode(context)

            val batteryStatus = context.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
            val rawLevel = batteryStatus?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
            val scale = batteryStatus?.getIntExtra(BatteryManager.EXTRA_SCALE, -1) ?: -1
            val hasBattery = rawLevel >= 0 && scale > 0
            val batteryPct = if (hasBattery) ((rawLevel * 100f) / scale).toInt().coerceIn(0, 100) else 0
            val status = batteryStatus?.getIntExtra(BatteryManager.EXTRA_STATUS, -1) ?: -1
            val isCharging = status == BatteryManager.BATTERY_STATUS_CHARGING ||
                status == BatteryManager.BATTERY_STATUS_FULL

            val usedMinutes = UsageStatsHelper.getTodayUsedMinutes(context).coerceIn(0, 1440)
            MammiesConstants.setUsedMinutes(context, usedMinutes)

            val updates = mutableMapOf<String, Any>(
                "isCharging" to isCharging,
                "isOnline" to true,
                "usedMinutes" to usedMinutes,
                "platform" to "android",
                "updatedAt" to FieldValue.serverTimestamp()
            )
            if (hasBattery) {
                updates["battery"] = batteryPct
            }

            val batteryLabel = if (hasBattery) "$batteryPct%" else "غير متاحة"
            var telemetrySummary = "البطارية: $batteryLabel · استخدام اليوم: $usedMinutes دقيقة"

            if (location != null) {
                updates["lat"] = location.latitude
                updates["lng"] = location.longitude
                val latStr = String.format(Locale.US, "%.4f", location.latitude)
                val lngStr = String.format(Locale.US, "%.4f", location.longitude)
                updates["locationName"] = "GPS أندرويد مباشر ($latStr, $lngStr)".take(180)
                telemetrySummary += "\nآخر موقع: $latStr, $lngStr"
            }

            MammiesConstants.saveLastTelemetry(context, telemetrySummary)
            val db = MammiesConstants.firestore()
            db.collection("children").document(childDocId).set(updates, SetOptions.merge())

            if (!pairingCode.isNullOrBlank() && location != null) {
                val locPayload = hashMapOf<String, Any>(
                    "pairingCode" to pairingCode.take(20),
                    "latitude" to location.latitude,
                    "longitude" to location.longitude,
                    "accuracy" to location.accuracy.toDouble(),
                    "isOnline" to true,
                    "status" to "نشط ومتصل بالشبكة",
                    "updatedAt" to FieldValue.serverTimestamp()
                )
                if (hasBattery) {
                    locPayload["batteryLevel"] = batteryPct
                }
                db.collection("locations").document(pairingCode).set(locPayload, SetOptions.merge())
            }
        }
    }
}
