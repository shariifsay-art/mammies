package com.mammies.kidssafety

import android.Manifest
import android.app.AlertDialog
import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.text.InputType
import android.view.View
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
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
import com.google.firebase.firestore.SetOptions
import com.google.firebase.messaging.FirebaseMessaging
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class MainActivity : AppCompatActivity() {

    private lateinit var auth: FirebaseAuth
    private lateinit var tvStatus: TextView
    private lateinit var tvChildTelemetry: TextView
    private lateinit var layoutModeSelector: LinearLayout
    private lateinit var layoutChildSetup: LinearLayout
    private lateinit var layoutChildActive: LinearLayout
    private lateinit var etChildName: EditText
    private lateinit var etPairingCode: EditText
    private lateinit var etMotherPin: EditText

    private val permissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { }

    private val googleSignInLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val task = GoogleSignIn.getSignedInAccountFromIntent(result.data)
        try {
            val account = task.getResult(ApiException::class.java)
            val cred = GoogleAuthProvider.getCredential(account.idToken, null)
            auth.signInWithCredential(cred).addOnSuccessListener {
                refreshUi()
                Toast.makeText(this, "تم تسجيل الدخول بحساب Google!", Toast.LENGTH_SHORT).show()
            }
        } catch (e: Exception) {
            Toast.makeText(
                this,
                "تعذر تسجيل دخول Google (يمكنك إكمال الربط مباشرة بكود ماما MOM-): ${e.localizedMessage}",
                Toast.LENGTH_LONG
            ).show()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Check if already configured in Mom Mode and not explicitly switching mode
        val showPicker = intent.getBooleanExtra("show_mode_picker", false)
        if (!showPicker && MammiesConstants.getAppMode(this) == "mom") {
            startActivity(Intent(this, MomModeActivity::class.java))
            finish()
            return
        }

        setContentView(R.layout.activity_main)

        auth = FirebaseAuth.getInstance()
        tvStatus = findViewById(R.id.tvStatus)
        tvChildTelemetry = findViewById(R.id.tvChildTelemetry)
        layoutModeSelector = findViewById(R.id.layoutModeSelector)
        layoutChildSetup = findViewById(R.id.layoutChildSetup)
        layoutChildActive = findViewById(R.id.layoutChildActive)
        etChildName = findViewById(R.id.etChildName)
        etPairingCode = findViewById(R.id.etPairingCode)
        etMotherPin = findViewById(R.id.etMotherPin)

        // Mode picker actions
        findViewById<Button>(R.id.btnSelectMomMode).setOnClickListener {
            MammiesConstants.saveAppMode(this, "mom")
            startActivity(Intent(this, MomModeActivity::class.java))
            finish()
        }

        findViewById<Button>(R.id.btnSelectChildMode).setOnClickListener {
            MammiesConstants.saveAppMode(this, "child")
            requestCorePermissions()
            refreshUi()
        }

        // Child setup actions
        findViewById<Button>(R.id.btnGoogleSignIn).setOnClickListener { startGoogleSignIn() }
        findViewById<Button>(R.id.btnPairDevice).setOnClickListener { pairWithParentCode() }
        findViewById<Button>(R.id.btnEnableBgLocation).setOnClickListener { requestBackgroundLocation() }
        findViewById<Button>(R.id.btnEnableUsageStats).setOnClickListener {
            startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS))
            Toast.makeText(this, "فعّلي صلاحية الوصول لبيانات الاستخدام لتطبيق ماميز", Toast.LENGTH_LONG).show()
        }
        findViewById<Button>(R.id.btnEnableAdmin).setOnClickListener { promptDeviceAdmin() }
        val btnEnableAccessibility = findViewById<Button>(R.id.btnEnableAccessibility)
        if (BuildConfig.ENABLE_ACCESSIBILITY_BLOCKER) {
            btnEnableAccessibility.setOnClickListener { promptAccessibility() }
        } else {
            btnEnableAccessibility.visibility = View.GONE
        }
        findViewById<Button>(R.id.btnBackToModePicker).setOnClickListener {
            MammiesConstants.saveAppMode(this, null)
            refreshUi()
        }

        // Active Child Dashboard actions
        findViewById<Button>(R.id.btnSos).setOnClickListener { sendSosAlert() }
        findViewById<Button>(R.id.btnSafeCheckIn).setOnClickListener { sendSafeCheckIn() }
        findViewById<Button>(R.id.btnSyncNow).setOnClickListener {
            LocationForegroundService.triggerImmediateSync(this)
            Toast.makeText(this, "جاري إرسال الموقع والاستخدام المحدّث لماما...", Toast.LENGTH_SHORT).show()
            refreshUi()
        }
        findViewById<Button>(R.id.btnParentSettings).setOnClickListener {
            verifyMotherAccess {
                MammiesConstants.grantTemporaryUnlockGrace(this)
                showParentOptionsDialog()
            }
        }

        findViewById<TextView>(R.id.tvPrivacyLink).setOnClickListener {
            try {
                startActivity(
                    Intent(
                        Intent.ACTION_VIEW,
                        Uri.parse("${MammiesConstants.PRODUCTION_WEB_URL}/privacy")
                    )
                )
            } catch (_: Exception) {
                Toast.makeText(this, "${MammiesConstants.PRODUCTION_WEB_URL}/privacy", Toast.LENGTH_LONG).show()
            }
        }

        if (MammiesConstants.getAppMode(this) == "child" && MammiesConstants.getChildDocId(this) != null) {
            startProtectionService()
        }

        refreshUi()
    }

    override fun onResume() {
        super.onResume()
        refreshUi()
    }

    private fun refreshUi() {
        val mode = MammiesConstants.getAppMode(this)
        val childDocId = MammiesConstants.getChildDocId(this)

        when {
            mode != "child" -> {
                layoutModeSelector.visibility = View.VISIBLE
                layoutChildSetup.visibility = View.GONE
                layoutChildActive.visibility = View.GONE
                tvStatus.text = "رعاية الأم والأسرة · حماية ذكية للأطفال (v1.2.2)"
            }
            childDocId == null -> {
                layoutModeSelector.visibility = View.GONE
                layoutChildSetup.visibility = View.VISIBLE
                layoutChildActive.visibility = View.GONE
                val user = auth.currentUser
                tvStatus.text = if (user != null && !user.isAnonymous) {
                    "وضع الطفل · مسجل كـ ${user.email ?: "حساب ماما"}. أدخلي كود الربط."
                } else {
                    "وضع الطفل · أدخلي اسم الطفل وكود الربط MOM- من هاتف ماما."
                }
            }
            else -> {
                layoutModeSelector.visibility = View.GONE
                layoutChildSetup.visibility = View.GONE
                layoutChildActive.visibility = View.VISIBLE
                val childName = MammiesConstants.getChildName(this)
                val code = MammiesConstants.getPairingCode(this) ?: ""
                val used = MammiesConstants.getUsedMinutes(this)
                val allowed = MammiesConstants.getAllowedMinutes(this)
                val lockedText = if (MammiesConstants.isScreenLocked(this)) "مقفول بأمر ماما 🔒" else "نشط ومراقب بأمان 🛡️"
                tvStatus.text = "هاتف $childName ($code) — $lockedText"
                tvChildTelemetry.text =
                    "${MammiesConstants.getLastTelemetry(this)}\nالحد اليومي المسموح: $allowed دقيقة (المستخدم: $used دقيقة)"
            }
        }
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

    private fun requestBackgroundLocation() {
        AlertDialog.Builder(this)
            .setTitle("إفصاح مهم حول الموقع الجغرافي")
            .setMessage(
                "يجمع تطبيق ماميز موقع هاتف الطفل الجغرافي (GPS) حتى عندما يكون التطبيق مغلقاً أو يعمل في الخلفية، وذلك فقط لمشاركة الموقع مع ولي الأمر المربوط وحماية الطفل. لا نبيع أو نشارك الموقع مع أي جهة إعلانية."
            )
            .setPositiveButton("موافقة ومتابعة") { _, _ ->
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    permissionLauncher.launch(arrayOf(Manifest.permission.ACCESS_BACKGROUND_LOCATION))
                } else {
                    requestCorePermissions()
                }
                Toast.makeText(this, "اختاري (السماح طوال الوقت) للموقع لضمان التتبع في الخلفية", Toast.LENGTH_LONG).show()
            }
            .setNegativeButton("إلغاء", null)
            .show()
    }

    private fun startGoogleSignIn() {
        try {
            val gso = GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
                .requestIdToken(getString(R.string.default_web_client_id))
                .requestEmail()
                .build()
            val client = GoogleSignIn.getClient(this, gso)
            googleSignInLauncher.launch(client.signInIntent)
        } catch (e: Exception) {
            Toast.makeText(this, "يمكنك إتمام الربط مباشرة بكود ماما بدون Google", Toast.LENGTH_SHORT).show()
        }
    }

    private fun pairWithParentCode() {
        val code = etPairingCode.text.toString().trim().uppercase(Locale.US)
        val pin = etMotherPin.text.toString().trim()
        if (!code.startsWith("MOM-")) {
            Toast.makeText(this, "أدخلي كود ربط صحيح يبدأ بـ MOM-", Toast.LENGTH_SHORT).show()
            return
        }
        if (pin.length < 4 && !MammiesConstants.hasMotherPin(this)) {
            Toast.makeText(this, "أنشئي رمز سري للأم من 4 إلى 6 أرقام لحماية الإعدادات", Toast.LENGTH_SHORT).show()
            return
        }
        if (pin.length >= 4) {
            MammiesConstants.saveMotherPin(this, pin)
        }

        val currentUser = auth.currentUser
        if (currentUser != null) {
            completePairingWithUid(currentUser.uid, code)
        } else {
            auth.signInAnonymously()
                .addOnSuccessListener { res ->
                    val uid = res.user?.uid ?: return@addOnSuccessListener
                    completePairingWithUid(uid, code)
                }
                .addOnFailureListener { e ->
                    val rawMsg = e.localizedMessage ?: ""
                    val friendly = if (rawMsg.contains("ADMIN_ONLY_OPERATION", ignoreCase = true) ||
                        rawMsg.contains("not allowed", ignoreCase = true)
                    ) {
                        "يلزم تفعيل Anonymous Auth في Firebase Console (Authentication -> Sign-in method) أو تسجيل الدخول بحساب Google."
                    } else {
                        "تعذر الاتصال بـ Firebase: $rawMsg"
                    }
                    Toast.makeText(this, friendly, Toast.LENGTH_LONG).show()
                }
        }
    }

    private fun completePairingWithUid(childUid: String, code: String) {
        val childName = etChildName.text.toString().trim().ifEmpty { "طفلي" }
        val db = MammiesConstants.firestore()
        db.collection("pairings").document(code).get()
            .addOnSuccessListener { invite ->
                if (!invite.exists() || invite.getBoolean("active") != true) {
                    Toast.makeText(this, "كود الربط غير نشط أو غير موجود في هاتف ماما", Toast.LENGTH_LONG).show()
                    return@addOnSuccessListener
                }

                val parentUid = invite.getString("parentUid") ?: return@addOnSuccessListener
                val childDocId = "${parentUid}_${childUid}"
                val childRef = db.collection("children").document(childDocId)

                val proceedWithPairing: (String) -> Unit = { fcmToken ->
                    val safeUsedMinutes = UsageStatsHelper.getTodayUsedMinutes(this).coerceIn(0, 1440)
                    val safeDeviceName = "${Build.MANUFACTURER} ${Build.MODEL}".take(100)

                    childRef.get().addOnSuccessListener { existingSnap ->
                        if (existingSnap.exists()) {
                            childRef.update(
                                mapOf(
                                    "deviceName" to safeDeviceName,
                                    "isOnline" to true,
                                    "usedMinutes" to safeUsedMinutes,
                                    "fcmToken" to fcmToken,
                                    "platform" to "android",
                                    "updatedAt" to FieldValue.serverTimestamp()
                                )
                            ).addOnSuccessListener {
                                MammiesConstants.saveChildSession(this, childDocId, code, childName)
                                startProtectionService()
                                LocationForegroundService.triggerImmediateSync(this)
                                refreshUi()
                                Toast.makeText(this, "تم تحديث ربط هاتف الطفل وتفعيل الحماية في الخلفية!", Toast.LENGTH_LONG).show()
                            }.addOnFailureListener { e ->
                                Toast.makeText(this, "خطأ في تحديث الربط: ${e.localizedMessage}", Toast.LENGTH_LONG).show()
                            }
                        } else {
                            val payload = hashMapOf(
                                "parentUid" to parentUid,
                                "childUid" to childUid,
                                "pairingCode" to code,
                                "name" to childName.take(60),
                                "deviceName" to safeDeviceName,
                                "battery" to 90,
                                "isCharging" to false,
                                "isOnline" to true,
                                "distanceMeters" to 0,
                                "locationName" to "متصل بتطبيق ماميز للأندرويد",
                                "allowedMinutes" to 120,
                                "usedMinutes" to safeUsedMinutes,
                                "isLocked" to false,
                                "sosActive" to false,
                                "fcmToken" to fcmToken,
                                "platform" to "android",
                                "blockedApps" to emptyList<String>(),
                                "createdAt" to FieldValue.serverTimestamp(),
                                "updatedAt" to FieldValue.serverTimestamp()
                            )

                            childRef.set(payload)
                                .addOnSuccessListener {
                                    MammiesConstants.saveChildSession(this, childDocId, code, childName)
                                    startProtectionService()
                                    LocationForegroundService.triggerImmediateSync(this)
                                    refreshUi()
                                    Toast.makeText(this, "تم ربط هاتف الطفل وتفعيل الحماية في الخلفية!", Toast.LENGTH_LONG).show()
                                }
                                .addOnFailureListener { e ->
                                    Toast.makeText(this, "خطأ في الربط: ${e.localizedMessage}", Toast.LENGTH_LONG).show()
                                }
                        }
                    }.addOnFailureListener { e ->
                        Toast.makeText(this, "خطأ في التحقق من الجهاز: ${e.localizedMessage}", Toast.LENGTH_LONG).show()
                    }
                }

                try {
                    FirebaseMessaging.getInstance().token.addOnCompleteListener { tokenTask ->
                        val fcmToken = (if (tokenTask.isSuccessful) tokenTask.result else "").orEmpty().take(512)
                        proceedWithPairing(fcmToken)
                    }
                } catch (_: Exception) {
                    // Huawei devices without GMS fall back cleanly to Firestore real-time commands
                    proceedWithPairing("")
                }
            }
            .addOnFailureListener { e ->
                Toast.makeText(this, "خطأ في التحقق من الكود: ${e.localizedMessage}", Toast.LENGTH_LONG).show()
            }
    }

    private fun verifyMotherAccess(onVerified: () -> Unit) {
        if (MammiesConstants.hasMotherPin(this)) {
            val input = EditText(this).apply {
                inputType = InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_VARIATION_PASSWORD
                hint = "رمز الأم السري"
            }
            AlertDialog.Builder(this)
                .setTitle("تحقق الأم")
                .setMessage("أدخلي رمز الأم السري للوصول إلى الإعدادات")
                .setView(input)
                .setPositiveButton("تأكيد") { _, _ ->
                    if (MammiesConstants.verifyMotherPin(this, input.text.toString())) {
                        onVerified()
                    } else {
                        Toast.makeText(this, "رمز الأم غير صحيح", Toast.LENGTH_SHORT).show()
                    }
                }
                .setNegativeButton("إلغاء", null)
                .show()
            return
        }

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
                    onVerified()
                }
            }
        )
        val builder = BiometricPrompt.PromptInfo.Builder()
            .setTitle("تحقق الأم")
            .setSubtitle("المصادقة البيومترية لفتح إعدادات الحماية")
            .setAllowedAuthenticators(authenticators)
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
            builder.setNegativeButtonText("إلغاء")
        }
        prompt.authenticate(builder.build())
    }

    private fun showParentOptionsDialog() {
        val permissionsLabel = if (BuildConfig.ENABLE_ACCESSIBILITY_BLOCKER) {
            "تفعيل صلاحيات الحماية (الموقع / الوقت / القفل / الحظر)"
        } else {
            "تفعيل صلاحيات الحماية (الموقع / الوقت / القفل)"
        }
        val options = arrayOf(
            permissionsLabel,
            "التبديل إلى وضع الأم",
            "فك ربط هاتف الطفل وإعادة الإعداد"
        )
        AlertDialog.Builder(this)
            .setTitle("إعدادات الأم")
            .setItems(options) { _, which ->
                when (which) {
                    0 -> {
                        layoutModeSelector.visibility = View.GONE
                        layoutChildSetup.visibility = View.VISIBLE
                        layoutChildActive.visibility = View.GONE
                    }
                    1 -> {
                        stopService(Intent(this, LocationForegroundService::class.java))
                        MammiesConstants.saveAppMode(this, "mom")
                        startActivity(Intent(this, MomModeActivity::class.java))
                        finish()
                    }
                    2 -> {
                        stopService(Intent(this, LocationForegroundService::class.java))
                        MammiesConstants.clearChildSession(this)
                        MammiesConstants.saveAppMode(this, null)
                        refreshUi()
                    }
                }
            }
            .setNegativeButton("إغلاق", null)
            .show()
    }

    private fun promptDeviceAdmin() {
        val comp = ComponentName(this, MammiesDeviceAdminReceiver::class.java)
        val intent = Intent(DevicePolicyManager.ACTION_ADD_DEVICE_ADMIN).apply {
            putExtra(DevicePolicyManager.EXTRA_DEVICE_ADMIN, comp)
            putExtra(
                DevicePolicyManager.EXTRA_ADD_EXPLANATION,
                "مطلوب لقفل الشاشة وقت النوم والمذاكرة ومنع الحذف العشوائي بأمر من ماما."
            )
        }
        startActivity(intent)
    }

    private fun promptAccessibility() {
        startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
        Toast.makeText(this, "فعّلي خيار (ماميز - حماية تطبيقات الطفل)", Toast.LENGTH_LONG).show()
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
