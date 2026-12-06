package com.mammies.kidssafety

import android.app.AlertDialog
import android.os.Build
import android.os.Bundle
import android.text.InputType
import android.widget.Button
import android.widget.EditText
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import com.google.firebase.firestore.FieldValue
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class LockScreenActivity : AppCompatActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
        }
        setContentView(R.layout.activity_lock_screen)

        val reason = intent.getStringExtra("lock_reason")
            ?: when {
                MammiesConstants.isScreenTimeExceeded(this) ->
                    "انتهى وقت الشاشة المسموح به لهذا اليوم. استمتع بوقتك مع العائلة!"
                MammiesConstants.isScreenLocked(this) || MammiesConstants.isAppLockActive(this) ->
                    "تم قفل الشاشة مؤقتاً بأمر من ماما للمذاكرة أو الراحة."
                else ->
                    "هذا التطبيق غير مسموح بفتحه حالياً حسب إعدادات ماما."
            }

        findViewById<TextView>(R.id.tvLockReason).text = reason

        findViewById<Button>(R.id.btnLockSos).setOnClickListener {
            val docId = MammiesConstants.getChildDocId(this)
            if (docId.isNullOrBlank()) {
                Toast.makeText(this, "الجهاز غير مربوط بحساب ماما بعد", Toast.LENGTH_SHORT).show()
                return@setOnClickListener
            }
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
                    Toast.makeText(this, "تم إرسال استغاثة SOS لماما فوراً!", Toast.LENGTH_LONG).show()
                }
        }

        findViewById<Button>(R.id.btnMotherPinUnlock).setOnClickListener {
            promptMotherPinUnlock()
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                // Keep lock overlay enforced unless Mother PIN is verified
            }
        })
    }

    private fun promptMotherPinUnlock() {
        if (!MammiesConstants.hasMotherPin(this)) {
            MammiesConstants.grantTemporaryUnlockGrace(this)
            finish()
            return
        }
        val input = EditText(this).apply {
            inputType = InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_VARIATION_PASSWORD
            hint = "رمز الأم السري"
        }
        AlertDialog.Builder(this)
            .setTitle("تحقق الأم")
            .setMessage("أدخلي رمز الأم السري لتجاوز القفل مؤقتاً")
            .setView(input)
            .setPositiveButton("تأكيد") { _, _ ->
                if (MammiesConstants.verifyMotherPin(this, input.text.toString())) {
                    MammiesConstants.grantTemporaryUnlockGrace(this)
                    Toast.makeText(this, "تم فتح القفل مؤقتاً لمدة دقيقة", Toast.LENGTH_SHORT).show()
                    finish()
                } else {
                    Toast.makeText(this, "رمز الأم غير صحيح", Toast.LENGTH_SHORT).show()
                }
            }
            .setNegativeButton("إلغاء", null)
            .show()
    }
}
