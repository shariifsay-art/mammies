package com.mammies.childmonitor.receiver

import android.app.admin.DeviceAdminReceiver
import android.content.Context
import android.content.Intent
import android.widget.Toast

/**
 * Device Admin Receiver to prevent unauthorized uninstallation of Child Monitor app.
 * When enabled, the Android OS blocks the direct "Uninstall" action unless deactivated.
 */
class ChildDeviceAdminReceiver : DeviceAdminReceiver() {

    override fun onEnabled(context: Context, intent: Intent) {
        super.onEnabled(context, intent)
        Toast.makeText(
            context,
            "تم تفعيل حماية مسؤول الجهاز: التطبيق محمي الآن ضد الإلغاء أو الحذف العشوائي ✓",
            Toast.LENGTH_LONG
        ).show()
    }

    override fun onDisableRequested(context: Context, intent: Intent): CharSequence {
        return "⚠️ تحذير أمني خاص بولي الأمر:\nهذا التطبيق مخصص لحماية الأبناء ولا يجوز حذفه أو إيقاف أذوناته إلا بإذن وموافقة الأم."
    }

    override fun onDisabled(context: Context, intent: Intent) {
        super.onDisabled(context, intent)
        Toast.makeText(
            context,
            "تم تعطيل صلاحية مسؤول الجهاز للتطبيق.",
            Toast.LENGTH_LONG
        ).show()
    }
}
