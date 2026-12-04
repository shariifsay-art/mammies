package com.mammies.childmonitor.data

import android.os.Build
import android.util.Log
import com.google.firebase.FirebaseApp
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.SetOptions
import kotlinx.coroutines.tasks.await

class FirebaseLocationRepository {

    companion object {
        private const val TAG = "ChildLocationRepo"
        const val DATABASE_ID = "ai-studio-a9d71f5e-1119-49f9-a9fd-4073fa2ecfc4"
    }

    private val auth: FirebaseAuth by lazy { FirebaseAuth.getInstance() }

    private val firestore: FirebaseFirestore by lazy {
        try {
            FirebaseFirestore.getInstance(FirebaseApp.getInstance(), DATABASE_ID)
        } catch (e: Exception) {
            Log.w(TAG, "Named database fallback to default: ${e.message}")
            FirebaseFirestore.getInstance()
        }
    }

    suspend fun ensureAuthenticated(): String {
        val currentUser = auth.currentUser
        if (currentUser != null) {
            return currentUser.uid
        }
        return try {
            val authResult = auth.signInAnonymously().await()
            authResult.user?.uid ?: "anonymous_${Build.DEVICE}"
        } catch (e: Exception) {
            Log.e(TAG, "Anonymous sign in error: ${e.message}")
            "device_${Build.SERIAL.take(8)}"
        }
    }

    suspend fun uploadLocation(
        pairingCode: String,
        latitude: Double,
        longitude: Double,
        accuracy: Double,
        batteryLevel: Int
    ): Result<Unit> {
        return runCatching {
            ensureAuthenticated()
            val cleanCode = pairingCode.trim().uppercase()

            val locationPayload = hashMapOf(
                "pairingCode" to cleanCode,
                "latitude" to latitude,
                "longitude" to longitude,
                "accuracy" to accuracy,
                "batteryLevel" to batteryLevel,
                "isOnline" to true,
                "status" to "نشط ومتصل بالشبكة",
                "updatedAt" to FieldValue.serverTimestamp()
            )

            // 1. Direct path required by user: /locations/{pairingCode}
            firestore.collection("locations")
                .document(cleanCode)
                .set(locationPayload, SetOptions.merge())
                .await()

            // 2. Also sync to /pairings/{pairingCode} parent mapping if exists
            try {
                val pairingSnap = firestore.collection("pairings").document(cleanCode).get().await()
                if (pairingSnap.exists()) {
                    val parentUid = pairingSnap.getString("parentUid")
                    val childUid = auth.currentUser?.uid
                    if (!parentUid.isNullOrEmpty() && !childUid.isNullOrEmpty()) {
                        val childDocId = "${parentUid}_${childUid}"
                        val childPayload = hashMapOf<String, Any>(
                            "lat" to latitude,
                            "lng" to longitude,
                            "battery" to batteryLevel,
                            "isOnline" to true,
                            "locationName" to "موقع دقيق (${String.format("%.4f", latitude)}, ${String.format("%.4f", longitude)})",
                            "updatedAt" to FieldValue.serverTimestamp()
                        )
                        firestore.collection("children").document(childDocId)
                            .set(childPayload, SetOptions.merge())
                            .await()
                    }
                }
            } catch (e: Exception) {
                Log.d(TAG, "Parent child map update skipped: ${e.message}")
            }

            Log.d(TAG, "Location successfully synced for code: $cleanCode ($latitude, $longitude)")
        }
    }
}
