package com.mammies.kidssafety

import com.google.firebase.firestore.FieldValue
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage

class MammiesFirebaseMessagingService : FirebaseMessagingService() {

    override fun onNewToken(token: String) {
        super.onNewToken(token)
        val childDocId = MammiesConstants.getChildDocId(applicationContext) ?: return
        if (com.google.firebase.auth.FirebaseAuth.getInstance().currentUser == null) return
        MammiesConstants.firestore()
            .collection("children")
            .document(childDocId)
            .update(
                mapOf(
                    "fcmToken" to token.take(512),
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

        LocationForegroundService.executeCommand(applicationContext, commandType, targetValue)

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
}
