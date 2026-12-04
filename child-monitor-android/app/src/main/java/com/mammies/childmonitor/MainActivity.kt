package com.mammies.childmonitor

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.compose.setContent
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import com.mammies.childmonitor.data.PreferencesManager
import com.mammies.childmonitor.service.LocationForegroundService
import com.mammies.childmonitor.ui.screens.MainMonitorScreen
import com.mammies.childmonitor.ui.screens.PairingScreen
import com.mammies.childmonitor.ui.screens.ParentPasswordSetupScreen
import com.mammies.childmonitor.ui.screens.PermissionWalkthroughScreen
import com.mammies.childmonitor.ui.theme.ChildMonitorTheme

enum class ScreenState {
    PERMISSIONS,
    PAIRING,
    PASSWORD_SETUP,
    MAIN_MONITOR
}

class MainActivity : FragmentActivity() {

    private lateinit var prefsManager: PreferencesManager

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefsManager = PreferencesManager(this)

        setContent {
            ChildMonitorTheme {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background
                ) {
                    var currentScreen by remember { mutableStateOf(resolveInitialScreen()) }
                    var pairingCode by remember { mutableStateOf(prefsManager.getPairingCode() ?: "") }
                    var isMonitoringActive by remember { mutableStateOf(prefsManager.isMonitoringActive()) }
                    var lastSyncTime by remember { mutableStateOf(prefsManager.getLastSyncTime()) }
                    var lastLat by remember { mutableStateOf(prefsManager.getLastLatitude()) }
                    var lastLng by remember { mutableStateOf(prefsManager.getLastLongitude()) }
                    var lastStatusText by remember { mutableStateOf(prefsManager.getLastStatus()) }

                    fun refreshState() {
                        pairingCode = prefsManager.getPairingCode() ?: ""
                        isMonitoringActive = prefsManager.isMonitoringActive()
                        lastSyncTime = prefsManager.getLastSyncTime()
                        lastLat = prefsManager.getLastLatitude()
                        lastLng = prefsManager.getLastLongitude()
                        lastStatusText = prefsManager.getLastStatus()
                    }

                    when (currentScreen) {
                        ScreenState.PERMISSIONS -> {
                            PermissionWalkthroughScreen(
                                onAllPermissionsGranted = {
                                    currentScreen = if (prefsManager.hasPairingCode()) {
                                        if (prefsManager.isMonitoringActive()) {
                                            LocationForegroundService.start(this@MainActivity)
                                        }
                                        ScreenState.MAIN_MONITOR
                                    } else {
                                        ScreenState.PAIRING
                                    }
                                }
                            )
                        }

                        ScreenState.PAIRING -> {
                            PairingScreen(
                                onPairingSuccess = { code ->
                                    prefsManager.savePairingCode(code)
                                    pairingCode = code
                                    isMonitoringActive = true
                                    // Start the 15-minute Foreground Service immediately
                                    LocationForegroundService.start(this@MainActivity)
                                    // Guide to Mother Password Setup if not already set
                                    currentScreen = if (prefsManager.hasCustomMotherPassword()) {
                                        ScreenState.MAIN_MONITOR
                                    } else {
                                        ScreenState.PASSWORD_SETUP
                                    }
                                }
                            )
                        }

                        ScreenState.PASSWORD_SETUP -> {
                            ParentPasswordSetupScreen(
                                currentPasswordSet = prefsManager.hasCustomMotherPassword(),
                                onSavePassword = { newPass ->
                                    prefsManager.saveMotherPassword(newPass)
                                    currentScreen = ScreenState.MAIN_MONITOR
                                },
                                onDismissOrSkip = {
                                    currentScreen = ScreenState.MAIN_MONITOR
                                }
                            )
                        }

                        ScreenState.MAIN_MONITOR -> {
                            MainMonitorScreen(
                                pairingCode = pairingCode,
                                isMonitoringActive = isMonitoringActive,
                                lastSyncTimestamp = lastSyncTime,
                                lastLatitude = lastLat,
                                lastLongitude = lastLng,
                                lastStatusText = lastStatusText,
                                onToggleMonitoring = { activate ->
                                    isMonitoringActive = activate
                                    prefsManager.setMonitoringActive(activate)
                                    if (activate) {
                                        LocationForegroundService.start(this@MainActivity)
                                    } else {
                                        LocationForegroundService.stop(this@MainActivity)
                                    }
                                    refreshState()
                                },
                                onForceSyncNow = {
                                    LocationForegroundService.forceSync(this@MainActivity)
                                    refreshState()
                                },
                                onResetPairing = {
                                    LocationForegroundService.stop(this@MainActivity)
                                    prefsManager.clearPairingCode()
                                    currentScreen = ScreenState.PAIRING
                                },
                                onOpenPasswordSetup = {
                                    currentScreen = ScreenState.PASSWORD_SETUP
                                },
                                onVerifyMotherPassword = { input ->
                                    prefsManager.verifyMotherPassword(input)
                                },
                                onRequestBiometricAuth = { title, subtitle, onSuccess, onFallbackToPin ->
                                    authenticateOwnerWithBiometrics(
                                        title = title,
                                        subtitle = subtitle,
                                        onSuccess = onSuccess,
                                        onFallbackToPin = onFallbackToPin
                                    )
                                }
                            )
                        }
                    }
                }
            }
        }
    }

    private fun authenticateOwnerWithBiometrics(
        title: String,
        subtitle: String,
        onSuccess: () -> Unit,
        onFallbackToPin: () -> Unit
    ) {
        val biometricManager = BiometricManager.from(this)
        val biometricAuthenticators =
            BiometricManager.Authenticators.BIOMETRIC_STRONG or BiometricManager.Authenticators.BIOMETRIC_WEAK

        if (biometricManager.canAuthenticate(biometricAuthenticators) != BiometricManager.BIOMETRIC_SUCCESS) {
            onFallbackToPin()
            return
        }

        val executor = ContextCompat.getMainExecutor(this)
        val prompt = BiometricPrompt(
            this,
            executor,
            object : BiometricPrompt.AuthenticationCallback() {
                override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                    super.onAuthenticationSucceeded(result)
                    onSuccess()
                }

                override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                    super.onAuthenticationError(errorCode, errString)
                    onFallbackToPin()
                }
            }
        )

        val promptInfo = BiometricPrompt.PromptInfo.Builder()
            .setTitle(title)
            .setSubtitle(subtitle)
            .setAllowedAuthenticators(biometricAuthenticators)
            .setNegativeButtonText("استخدام رمز الأم")
            .build()

        prompt.authenticate(promptInfo)
    }

    override fun onResume() {
        super.onResume()
        if (prefsManager.hasPairingCode() && prefsManager.isMonitoringActive() && hasAllPermissions()) {
            LocationForegroundService.start(this)
        }
    }

    private fun resolveInitialScreen(): ScreenState {
        if (!hasAllPermissions()) {
            return ScreenState.PERMISSIONS
        }
        if (!prefsManager.hasPairingCode()) {
            return ScreenState.PAIRING
        }
        // Auto-start foreground service if previously paired and active
        if (prefsManager.isMonitoringActive()) {
            LocationForegroundService.start(this)
        }
        return ScreenState.MAIN_MONITOR
    }

    private fun hasAllPermissions(): Boolean {
        val fineLocation = ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.ACCESS_FINE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED

        val bgLocation = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.ACCESS_BACKGROUND_LOCATION
            ) == PackageManager.PERMISSION_GRANTED
        } else {
            true
        }

        val notification = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
        } else {
            true
        }

        return fineLocation && bgLocation && notification
    }
}
