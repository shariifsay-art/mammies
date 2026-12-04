package com.mammies.childmonitor.service

import android.annotation.SuppressLint
import android.app.Notification
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.location.Location
import android.os.BatteryManager
import android.os.Build
import android.os.IBinder
import android.os.Looper
import android.util.Log
import androidx.core.app.NotificationCompat
import com.google.android.gms.location.FusedLocationProviderClient
import com.google.android.gms.location.LocationCallback
import com.google.android.gms.location.LocationRequest
import com.google.android.gms.location.LocationResult
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import com.mammies.childmonitor.ChildMonitorApp
import com.mammies.childmonitor.MainActivity
import com.mammies.childmonitor.R
import com.mammies.childmonitor.data.FirebaseLocationRepository
import com.mammies.childmonitor.data.PreferencesManager
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch

class LocationForegroundService : Service() {

    companion object {
        private const val TAG = "ChildLocationService"
        private const val NOTIFICATION_ID = 40401

        const val ACTION_START = "ACTION_START_LOCATION_SERVICE"
        const val ACTION_STOP = "ACTION_STOP_LOCATION_SERVICE"
        const val ACTION_FORCE_SYNC = "ACTION_FORCE_SYNC"

        // Periodic 15 minutes interval as requested by user
        const val INTERVAL_15_MINUTES_MS = 15 * 60 * 1000L
        const val FASTEST_INTERVAL_MS = 5 * 60 * 1000L

        fun start(context: Context) {
            val intent = Intent(context, LocationForegroundService::class.java).apply {
                action = ACTION_START
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }

        fun stop(context: Context) {
            val intent = Intent(context, LocationForegroundService::class.java).apply {
                action = ACTION_STOP
            }
            context.startService(intent)
        }

        fun forceSync(context: Context) {
            val intent = Intent(context, LocationForegroundService::class.java).apply {
                action = ACTION_FORCE_SYNC
            }
            context.startService(intent)
        }
    }

    private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private lateinit var fusedLocationClient: FusedLocationProviderClient
    private lateinit var prefsManager: PreferencesManager
    private val repository = FirebaseLocationRepository()

    private val locationCallback = object : LocationCallback() {
        override fun onLocationResult(result: LocationResult) {
            val location = result.lastLocation ?: return
            handleNewLocation(location)
        }
    }

    override fun onCreate() {
        super.onCreate()
        prefsManager = PreferencesManager(this)
        fusedLocationClient = LocationServices.getFusedLocationProviderClient(this)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_STOP -> {
                stopMonitoring()
                stopForeground(STOP_FOREGROUND_REMOVE)
                stopSelf()
                return START_NOT_STICKY
            }
            ACTION_FORCE_SYNC -> {
                requestImmediateLocation()
            }
            else -> {
                startForegroundNotification()
                startPeriodicLocationTracking()
            }
        }
        return START_STICKY
    }

    private fun startForegroundNotification() {
        val notification = buildForegroundNotification("الخدمة نشطة - يتم تحديث الموقع كل 15 دقيقة")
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

    private fun buildForegroundNotification(statusText: String): Notification {
        val launchIntent = Intent(this, MainActivity::class.java)
        val pendingIntent = PendingIntent.getActivity(
            this,
            0,
            launchIntent,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        val stopIntent = Intent(this, LocationForegroundService::class.java).apply {
            action = ACTION_STOP
        }
        val stopPendingIntent = PendingIntent.getService(
            this,
            1,
            stopIntent,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        return NotificationCompat.Builder(this, ChildMonitorApp.CHANNEL_ID)
            .setContentTitle(getString(R.string.notification_title))
            .setContentText(statusText)
            .setSmallIcon(android.R.drawable.ic_menu_mylocation)
            .setOngoing(true)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setContentIntent(pendingIntent)
            .addAction(android.R.drawable.ic_media_pause, "إيقاف مؤقت", stopPendingIntent)
            .build()
    }

    @SuppressLint("MissingPermission")
    private fun startPeriodicLocationTracking() {
        try {
            val locationRequest = LocationRequest.Builder(
                Priority.PRIORITY_HIGH_ACCURACY,
                INTERVAL_15_MINUTES_MS
            ).apply {
                setMinUpdateIntervalMillis(FASTEST_INTERVAL_MS)
                setWaitForAccurateLocation(false)
            }.build()

            fusedLocationClient.requestLocationUpdates(
                locationRequest,
                locationCallback,
                Looper.getMainLooper()
            )

            // Also trigger an immediate location lookup on launch
            requestImmediateLocation()
        } catch (e: SecurityException) {
            Log.e(TAG, "Missing location permission: ${e.message}")
        }
    }

    @SuppressLint("MissingPermission")
    private fun requestImmediateLocation() {
        try {
            fusedLocationClient.getCurrentLocation(Priority.PRIORITY_HIGH_ACCURACY, null)
                .addOnSuccessListener { loc: Location? ->
                    loc?.let { handleNewLocation(it) }
                }
        } catch (e: SecurityException) {
            Log.e(TAG, "Failed immediate location: ${e.message}")
        }
    }

    private fun handleNewLocation(location: Location) {
        val pairingCode = prefsManager.getPairingCode() ?: return
        val batteryPct = getBatteryPercentage()

        serviceScope.launch {
            val res = repository.uploadLocation(
                pairingCode = pairingCode,
                latitude = location.latitude,
                longitude = location.longitude,
                accuracy = location.accuracy.toDouble(),
                batteryLevel = batteryPct
            )

            val status = if (res.isSuccess) {
                "تمت المزامنة بنجاح (${String.format("%.4f", location.latitude)}, ${String.format("%.4f", location.longitude)})"
            } else {
                "تعذرت المزامنة: ${res.exceptionOrNull()?.message}"
            }

            prefsManager.saveLastLocation(location.latitude, location.longitude, status)

            // Update notification text
            val updatedNotification = buildForegroundNotification(
                "آخر تحديث: ${String.format("%.4f", location.latitude)}, ${String.format("%.4f", location.longitude)} (البطارية: $batteryPct%)"
            )
            val notificationManager = getSystemService(NotificationManager::class.java)
            notificationManager?.notify(NOTIFICATION_ID, updatedNotification)
        }
    }

    private fun getBatteryPercentage(): Int {
        val bm = getSystemService(Context.BATTERY_SERVICE) as? BatteryManager
        return bm?.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY) ?: 85
    }

    private fun stopMonitoring() {
        try {
            fusedLocationClient.removeLocationUpdates(locationCallback)
        } catch (e: Exception) {
            Log.e(TAG, "Error removing location updates: ${e.message}")
        }
        prefsManager.setMonitoringActive(false)
    }

    override fun onDestroy() {
        stopMonitoring()
        serviceScope.cancel()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
