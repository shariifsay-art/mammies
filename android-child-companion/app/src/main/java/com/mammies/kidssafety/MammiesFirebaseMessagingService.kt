package com.mammies.kidssafety

import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import android.media.RingtoneManager
import com.google.firebase.firestore.FieldValue
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage

class MammiesFirebaseMessagingService : FirebaseMessagingService() {

    override fun onNewToken(token: String) {
        super.onNewToken(token)
        val childDocId = MammiesConstants.getChildDocId(applicationContext) ?: return
        MammiesConstants.firestore()
            .collection("children")
            .document(childDocId)
            .update(
                mapOf(
                    "fcmToken" to token,
                    "platform" to "android",
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            )
    }

    override fun onMessageReceived(remoteMessage: RemoteMessage) {
        super.onMessageReceived(remoteMessage)
        val data = remoteMessage.data
        if (data["type"] != "MAMMIES_PARENTAL_COMMAND") return

        val commandType = data["commandType"] ?: return
        val commandId = data["commandId"] ?: ""
        val childId = data["childId"] ?: MammiesConstants.getChildDocId(applicationContext) ?: ""
        val targetValue = data["targetValue"] ?: ""

        when (commandType) {
            "LOCK_SCREEN" -> {
                MammiesConstants.setScreenLocked(applicationContext, true)
                lockDeviceNow()
            }
            "UNLOCK_SCREEN" -> {
                MammiesConstants.setScreenLocked(applicationContext, false)
            }
            "BLOCK_APPS" -> {
                val ids = if (targetValue == "none" || targetValue.isBlank()) {
                    emptyList()
                } else {
                    targetValue.split(",").map { it.trim() }.filter { it.isNotEmpty() }
                }
                MammiesConstants.saveBlockedApps(applicationContext, ids)
            }
            "RING_ALARM" -> {
                playLoudAlarm()
            }
            "REQUEST_LOCATION" -> {
                LocationForegroundService.triggerImmediateSync(applicationContext)
            }
        }

        if (childId.isNotEmpty() && commandId.isNotEmpty()) {
            MammiesConstants.firestore()
                .collection("children")
                .document(childId)
                .collection("commands")
                .document(commandId)
                .update(
                    mapOf(
                        "status" to "acknowledged",
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                )
        }
    }

    private fun lockDeviceNow() {
        val dpm = getSystemService(Context.DEVICE_POLICY_SERVICE) as DevicePolicyManager
        val adminComponent = ComponentName(this, MammiesDeviceAdminReceiver::class.java)
        if (dpm.isAdminActive(adminComponent)) {
            dpm.lockNow()
        }
    }

    private fun playLoudAlarm() {
        try {
            val uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
                ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
            val ringtone = RingtoneManager.getRingtone(applicationContext, uri)
            ringtone?.play()
        } catch (_: Exception) {
        }
    }
}
