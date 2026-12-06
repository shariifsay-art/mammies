package com.mammies.kidssafety

import android.app.admin.DeviceAdminReceiver
import android.content.Context
import android.content.Intent
import android.widget.Toast

class MammiesDeviceAdminReceiver : DeviceAdminReceiver() {
    override fun onEnabled(context: Context, intent: Intent) {
        super.onEnabled(context, intent)
        Toast.makeText(
            context,
            "تم تفعيل حماية مسؤول الجهاز من ماميز: القفل ومنع الحذف العشوائي مفعّلان",
            Toast.LENGTH_LONG
        ).show()
    }

    override fun onDisableRequested(context: Context, intent: Intent): CharSequence {
        return "⚠️ تنبيه أمني من ماميز:\nهذا الجهاز مرتبط بحماية الأسرة ولا يجوز إلغاء التفعيل أو حذف التطبيق إلا بإذن الأم."
    }

    override fun onDisabled(context: Context, intent: Intent) {
        super.onDisabled(context, intent)
        Toast.makeText(context, "تم تعطيل صلاحية مسؤول الجهاز", Toast.LENGTH_SHORT).show()
    }
}
