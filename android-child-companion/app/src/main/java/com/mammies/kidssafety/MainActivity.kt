package com.mammies.kidssafety

import android.Manifest
import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.widget.Button
import android.widget.EditText
import android.widget.TextView
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat
import com.google.android.gms.auth.api.signin.GoogleSignIn
import com.google.android.gms.auth.api.signin.GoogleSignInOptions
import com.google.android.gms.common.api.ApiException
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.GoogleAuthProvider
import com.google.firebase.firestore.FieldValue
import com.google.firebase.messaging.FirebaseMessaging
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class MainActivity : AppCompatActivity() {

    private lateinit var auth: FirebaseAuth
    private lateinit var tvStatus: TextView
    private lateinit var etChildName: EditText
    private lateinit var etPairingCode: EditText

    private val permissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { /* Permissions handled gracefully */ }

    private val googleSignInLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val task = GoogleSignIn.getSignedInAccountFromIntent(result.data)
        try {
            val account = task.getResult(ApiException::class.java)
            val cred = GoogleAuthProvider.getCredential(account.idToken, null)
            auth.signInWithCredential(cred).addOnSuccessListener {
                tvStatus.text = "تم تسجيل الدخول: ${account.email}"
                Toast.makeText(this, "تم تسجيل الدخول بنجاح!", Toast.LENGTH_SHORT).show()
            }
        } catch (e: Exception) {
            Toast.makeText(this, "فشل تسجيل الدخول: ${e.localizedMessage}", Toast.LENGTH_LONG).show()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        auth = FirebaseAuth.getInstance()
        tvStatus = findViewById(R.id.tvStatus)
        etChildName = findViewById(R.id.etChildName)
        etPairingCode = findViewById(R.id.etPairingCode)

        requestCorePermissions()
        refreshStatusBanner()

        findViewById<Button>(R.id.btnGoogleSignIn).setOnClickListener { startGoogleSignIn() }
        findViewById<Button>(R.id.btnPairDevice).setOnClickListener {
            runWithBiometricGuard(
                title = "تحقق المالك والأم",
                subtitle = "استخدم البصمة أو الوجه لتأكيد ربط الهاتف"
            ) {
                pairWithParentCode()
            }
        }
        findViewById<Button>(R.id.btnEnableAdmin).setOnClickListener {
            runWithBiometricGuard(
                title = "تحقق المالك والأم",
                subtitle = "المصادقة البيومترية لتفعيل صلاحية قفل الشاشة"
            ) {
                promptDeviceAdmin()
            }
        }
        findViewById<Button>(R.id.btnEnableAccessibility).setOnClickListener {
            runWithBiometricGuard(
                title = "تحقق المالك والأم",
                subtitle = "المصادقة البيومترية لتفعيل خدمة حظر التطبيقات"
            ) {
                promptAccessibility()
            }
        }
        findViewById<Button>(R.id.btnSos).setOnClickListener { sendSosAlert() }
        findViewById<Button>(R.id.btnSafeCheckIn).setOnClickListener { sendSafeCheckIn() }

        if (MammiesConstants.getChildDocId(this) != null) {
            startProtectionService()
        }
    }

    private fun runWithBiometricGuard(
        title: String,
        subtitle: String,
        onVerified: () -> Unit
    ) {
        val biometricManager = BiometricManager.from(this)
        val authenticators = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            BiometricManager.Authenticators.BIOMETRIC_STRONG or
                BiometricManager.Authenticators.BIOMETRIC_WEAK or
                BiometricManager.Authenticators.DEVICE_CREDENTIAL
        } else {
            BiometricManager.Authenticators.BIOMETRIC_WEAK
        }

        if (biometricManager.canAuthenticate(authenticators) != BiometricManager.BIOMETRIC_SUCCESS) {
            onVerified()
            return
        }

        val executor = ContextCompat.getMainExecutor(this)
        val prompt = BiometricPrompt(
            this,
            executor,
            object : BiometricPrompt.AuthenticationCallback() {
                override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                    super.onAuthenticationSucceeded(result)
                    onVerified()
                }

                override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                    super.onAuthenticationError(errorCode, errString)
                    Toast.makeText(
                        this@MainActivity,
                        "يتطلب هذا الإجراء التحقق بالبصمة أو الوجه للمتابعة",
                        Toast.LENGTH_SHORT
                    ).show()
                }
            }
        )

        val builder = BiometricPrompt.PromptInfo.Builder()
            .setTitle(title)
            .setSubtitle(subtitle)
            .setAllowedAuthenticators(authenticators)

        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
            builder.setNegativeButtonText("إلغاء")
        }

        prompt.authenticate(builder.build())
    }

    private fun requestCorePermissions() {
        val perms = mutableListOf(
            Manifest.permission.ACCESS_FINE_LOCATION,
            Manifest.permission.ACCESS_COARSE_LOCATION
        )
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            perms.add(Manifest.permission.POST_NOTIFICATIONS)
        }
        permissionLauncher.launch(perms.toTypedArray())
    }

    private fun refreshStatusBanner() {
        val docId = MammiesConstants.getChildDocId(this)
        val user = auth.currentUser
        tvStatus.text = when {
            docId != null -> "الجهاز مربوط ومراقب بأمان ($docId)"
            user != null -> "مسجل الدخول كـ ${user.email}. أدخل كود ماما لإتمام الربط."
            else -> "اضغط رقم 1 لتسجيل الدخول ثم أدخل كود الربط من هاتف ماما."
        }
    }

    private fun startGoogleSignIn() {
        val gso = GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
            .requestIdToken(getString(R.string.default_web_client_id))
            .requestEmail()
            .build()
        val client = GoogleSignIn.getClient(this, gso)
        googleSignInLauncher.launch(client.signInIntent)
    }

    private fun pairWithParentCode() {
        val user = auth.currentUser
        if (user == null) {
            Toast.makeText(this, "يرجى تسجيل الدخول بحساب Google أولاً", Toast.LENGTH_SHORT).show()
            return
        }
        val code = etPairingCode.text.toString().trim().uppercase(Locale.US)
        val childName = etChildName.text.toString().trim().ifEmpty { user.displayName ?: "طفلي" }
        if (!code.startsWith("MOM-")) {
            Toast.makeText(this, "أدخل كود ربط صحيح يبدأ بـ MOM-", Toast.LENGTH_SHORT).show()
            return
        }

        val db = MammiesConstants.firestore()
        db.collection("pairings").document(code).get().addOnSuccessListener { invite ->
            if (!invite.exists() || invite.getBoolean("active") != true) {
                Toast.makeText(this, "الكود غير نشط في هاتف ماما", Toast.LENGTH_LONG).show()
                return@addOnSuccessListener
            }

            val parentUid = invite.getString("parentUid") ?: return@addOnSuccessListener
            val childDocId = "${parentUid}_${user.uid}"

            FirebaseMessaging.getInstance().token.addOnCompleteListener { tokenTask ->
                val fcmToken = if (tokenTask.isSuccessful) tokenTask.result else ""
                val payload = hashMapOf(
                    "parentUid" to parentUid,
                    "childUid" to user.uid,
                    "pairingCode" to code,
                    "name" to childName.take(60),
                    "deviceName" to "${Build.MANUFACTURER} ${Build.MODEL}".take(100),
                    "battery" to 90,
                    "isCharging" to false,
                    "isOnline" to true,
                    "distanceMeters" to 0,
                    "locationName" to "متصل بتطبيق ماميز أندرويد",
                    "allowedMinutes" to 120,
                    "usedMinutes" to 0,
                    "isLocked" to false,
                    "sosActive" to false,
                    "fcmToken" to fcmToken,
                    "platform" to "android",
                    "blockedApps" to emptyList<String>(),
                    "createdAt" to FieldValue.serverTimestamp(),
                    "updatedAt" to FieldValue.serverTimestamp()
                )

                db.collection("children").document(childDocId).set(payload)
                    .addOnSuccessListener {
                        MammiesConstants.saveChildDocId(this, childDocId)
                        refreshStatusBanner()
                        startProtectionService()
                        Toast.makeText(this, "تم ربط الهاتف بنجاح!", Toast.LENGTH_LONG).show()
                    }
                    .addOnFailureListener { e ->
                        Toast.makeText(this, "خطأ في الربط: ${e.localizedMessage}", Toast.LENGTH_LONG).show()
                    }
            }
        }
    }

    private fun promptDeviceAdmin() {
        val comp = ComponentName(this, MammiesDeviceAdminReceiver::class.java)
        val intent = Intent(DevicePolicyManager.ACTION_ADD_DEVICE_ADMIN).apply {
            putExtra(DevicePolicyManager.EXTRA_DEVICE_ADMIN, comp)
            putExtra(
                DevicePolicyManager.EXTRA_ADD_EXPLANATION,
                "مطلوب لتنفيذ قفل الشاشة وقت النوم والمذاكرة بأمر من ماما."
            )
        }
        startActivity(intent)
    }

    private fun promptAccessibility() {
        startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
        Toast.makeText(this, "فعّل خيار (ماميز - حماية تطبيقات الطفل)", Toast.LENGTH_LONG).show()
    }

    private fun sendSosAlert() {
        val docId = MammiesConstants.getChildDocId(this) ?: return
        val timeStr = SimpleDateFormat("hh:mm a", Locale("ar")).format(Date())
        MammiesConstants.firestore().collection("children").document(docId)
            .update(
                mapOf(
                    "sosActive" to true,
                    "sosTime" to timeStr,
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            ).addOnSuccessListener {
                LocationForegroundService.triggerImmediateSync(this)
                Toast.makeText(this, "تم إرسال استغاثة SOS لهاتف ماما!", Toast.LENGTH_LONG).show()
            }
    }

    private fun sendSafeCheckIn() {
        val docId = MammiesConstants.getChildDocId(this) ?: return
        val timeStr = SimpleDateFormat("hh:mm a", Locale("ar")).format(Date())
        MammiesConstants.firestore().collection("children").document(docId)
            .update(
                mapOf(
                    "sosActive" to false,
                    "safeCheckInTime" to timeStr,
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            ).addOnSuccessListener {
                LocationForegroundService.triggerImmediateSync(this)
                Toast.makeText(this, "تم إرسال رسالة: أنا وصلت بأمان!", Toast.LENGTH_SHORT).show()
            }
    }

    private fun startProtectionService() {
        val intent = Intent(this, LocationForegroundService::class.java)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            startForegroundService(intent)
        } else {
            startService(intent)
        }
    }
}
