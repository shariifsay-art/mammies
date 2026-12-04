package com.mammies.kidssafety

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.view.accessibility.AccessibilityEvent

class AppBlockerAccessibilityService : AccessibilityService() {

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event?.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
        val pkgName = event.packageName?.toString() ?: return

        // Never block Mammies itself or system launcher/settings during recovery
        if (pkgName == applicationContext.packageName || pkgName == "com.android.systemui") return

        val blockedPackages = MammiesConstants.getBlockedPackages(applicationContext)
        val isLocked = MammiesConstants.isScreenLocked(applicationContext)

        if (isLocked || blockedPackages.contains(pkgName)) {
            performGlobalAction(GLOBAL_ACTION_HOME)
            val lockIntent = Intent(applicationContext, MainActivity::class.java).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
                putExtra("blocked_notice", true)
            }
            startActivity(lockIntent)
        }
    }

    override fun onInterrupt() {
        // Required override
    }
}
