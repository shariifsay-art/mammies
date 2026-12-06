package com.mammies.kidssafety

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.view.accessibility.AccessibilityEvent

class AppBlockerAccessibilityService : AccessibilityService() {

    private val safePackages = setOf(
        "com.android.systemui",
        "com.android.incallui",
        "com.google.android.dialer",
        "com.android.dialer",
        "com.android.permissioncontroller"
    )

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event?.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
        val pkgName = event.packageName?.toString() ?: return

        if (MammiesConstants.getAppMode(applicationContext) != "child") return
        if (MammiesConstants.getChildDocId(applicationContext) == null) return
        if (MammiesConstants.isInMotherGraceWindow(applicationContext)) return
        if (pkgName == applicationContext.packageName || safePackages.contains(pkgName)) return

        val blockedPackages = MammiesConstants.getBlockedPackages(applicationContext)
        val isLocked = MammiesConstants.isScreenLocked(applicationContext)
        val isAppLock = MammiesConstants.isAppLockActive(applicationContext)
        val quotaExceeded = MammiesConstants.isScreenTimeExceeded(applicationContext)

        val isSystemTamperTarget = pkgName == "com.android.settings" ||
            pkgName == "com.android.packageinstaller" ||
            pkgName == "com.google.android.packageinstaller"

        val shouldBlock = isLocked ||
            isAppLock ||
            quotaExceeded ||
            blockedPackages.contains(pkgName) ||
            (isSystemTamperTarget && MammiesConstants.hasMotherPin(applicationContext) && (isLocked || blockedPackages.isNotEmpty()))

        if (shouldBlock) {
            performGlobalAction(GLOBAL_ACTION_HOME)
            val reason = when {
                quotaExceeded -> "انتهى وقت الشاشة اليومي المسموح به (${MammiesConstants.getAllowedMinutes(applicationContext)} دقيقة)."
                isLocked || isAppLock -> "تم قفل الهاتف مؤقتاً بأمر من ماما للمذاكرة أو النوم."
                isSystemTamperTarget -> "تعديل الإعدادات محمي برمز الأم."
                else -> "هذا التطبيق محظور حالياً من لوحة ماما."
            }
            val lockIntent = Intent(applicationContext, LockScreenActivity::class.java).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
                putExtra("lock_reason", reason)
            }
            startActivity(lockIntent)
        }
    }

    override fun onInterrupt() {
        // Required override
    }
}
