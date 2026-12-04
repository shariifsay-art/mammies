package com.mammies.childmonitor.ui.screens

import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Fingerprint
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.VpnKey
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mammies.childmonitor.ui.theme.CardBorder
import com.mammies.childmonitor.ui.theme.CoralPrimary
import com.mammies.childmonitor.ui.theme.GreenSuccess
import com.mammies.childmonitor.ui.theme.Teal700
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@Composable
fun MainMonitorScreen(
    pairingCode: String,
    isMonitoringActive: Boolean,
    lastSyncTimestamp: Long,
    lastLatitude: Double?,
    lastLongitude: Double?,
    lastStatusText: String,
    onToggleMonitoring: (Boolean) -> Unit,
    onForceSyncNow: () -> Unit,
    onResetPairing: () -> Unit,
    onOpenPasswordSetup: () -> Unit,
    onVerifyMotherPassword: (String) -> Boolean,
    onRequestBiometricAuth: (
        title: String,
        subtitle: String,
        onSuccess: () -> Unit,
        onFallbackToPin: () -> Unit
    ) -> Unit
) {
    val statusBgColor by animateColorAsState(
        targetValue = if (isMonitoringActive) GreenSuccess.copy(alpha = 0.12f) else CoralPrimary.copy(alpha = 0.12f),
        label = "statusBg"
    )
    val statusTextColor by animateColorAsState(
        targetValue = if (isMonitoringActive) GreenSuccess else CoralPrimary,
        label = "statusText"
    )

    val formattedTime = remember(lastSyncTimestamp) {
        if (lastSyncTimestamp > 0) {
            val sdf = SimpleDateFormat("hh:mm:ss a", Locale.getDefault())
            sdf.format(Date(lastSyncTimestamp))
        } else {
            "في انتظار التحديث الأول"
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .padding(24.dp)
            .verticalScroll(rememberScrollState()),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(18.dp)
    ) {
        Spacer(modifier = Modifier.height(8.dp))

        // Main App Header
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Icon(
                imageVector = Icons.Default.Shield,
                contentDescription = null,
                tint = Teal700,
                modifier = Modifier.size(28.dp)
            )
            Text(
                text = "Child Monitor · حماية الطفل",
                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Black),
                color = MaterialTheme.colorScheme.onBackground
            )
        }

        // Primary Status Card ("الحالة: متصل")
        Card(
            modifier = Modifier
                .fillMaxWidth()
                .border(
                    width = 1.5.dp,
                    color = if (isMonitoringActive) GreenSuccess.copy(alpha = 0.4f) else CardBorder,
                    shape = RoundedCornerShape(24.dp)
                ),
            shape = RoundedCornerShape(24.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(24.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                // Pulsing Status Pill
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(30.dp))
                        .background(statusBgColor)
                        .padding(horizontal = 18.dp, vertical = 8.dp)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(10.dp)
                                .clip(CircleShape)
                                .background(statusTextColor)
                        )
                        Text(
                            text = if (isMonitoringActive) "الحالة: متصل" else "الحالة: متوقف مؤقتاً",
                            style = MaterialTheme.typography.titleMedium.copy(
                                fontWeight = FontWeight.Black,
                                fontSize = 16.sp
                            ),
                            color = statusTextColor
                        )
                    }
                }

                Text(
                    text = if (isMonitoringActive)
                        "يتم الحصول على الموقع الحالي ورفعه لقاعدة بيانات Firebase تلقائياً كل 15 دقيقة."
                    else
                        "المراقبة متوقفة مؤقتاً. اضغطي الزر بالأسفل لاستئناف رفع الموقع.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.75f),
                    textAlign = TextAlign.Center,
                    lineHeight = 18.sp
                )

                HorizontalDivider(color = CardBorder, thickness = 1.dp)

                // Pairing Info
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "كود الاقتران النشط:",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f)
                    )
                    Text(
                        text = pairingCode,
                        style = MaterialTheme.typography.titleMedium.copy(
                            fontWeight = FontWeight.Black,
                            fontFamily = FontFamily.Monospace,
                            color = Teal700
                        )
                    )
                }

                // Last sync time
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "آخر مزامنة ناجحة:",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f)
                    )
                    Text(
                        text = formattedTime,
                        style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.Bold),
                        color = MaterialTheme.colorScheme.onSurface
                    )
                }

                // Last coordinates if available
                if (lastLatitude != null && lastLongitude != null) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "الإحداثيات الحالية:",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f)
                        )
                        Text(
                            text = "${String.format("%.4f", lastLatitude)}, ${String.format("%.4f", lastLongitude)}",
                            style = MaterialTheme.typography.bodySmall.copy(
                                fontWeight = FontWeight.Bold,
                                fontFamily = FontFamily.Monospace
                            ),
                            color = MaterialTheme.colorScheme.onSurface
                        )
                    }
                }
            }
        }

        var showPinDialog by remember { mutableStateOf(false) }
        var pendingAction by remember { mutableStateOf<(() -> Unit)?>(null) }
        var pinInput by remember { mutableStateOf("") }
        var pinError by remember { mutableStateOf<String?>(null) }

        fun runProtectedOwnerAction(title: String, subtitle: String, action: () -> Unit) {
            onRequestBiometricAuth(
                title,
                subtitle,
                action,
                {
                    pendingAction = action
                    showPinDialog = true
                }
            )
        }

        // Anti-Uninstall Device Administrator Protection Card
        Card(
            modifier = Modifier
                .fillMaxWidth()
                .border(1.dp, CardBorder, RoundedCornerShape(20.dp)),
            shape = RoundedCornerShape(20.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(
                        imageVector = Icons.Default.Shield,
                        contentDescription = null,
                        tint = Teal700,
                        modifier = Modifier.size(20.dp)
                    )
                    Text(
                        text = "حماية هاتف الابن ضد إيقاف أو حذف التطبيق",
                        style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold),
                        color = MaterialTheme.colorScheme.onSurface
                    )
                }

                Text(
                    text = "هذه الحماية مطلوبة لحماية هاتف الابن: تمنع صلاحية مسؤول الجهاز (Device Administrator) والمصادقة البيومترية (البصمة/الوجه) وكلمة مرور الأم إيقاف الخدمة أو حذف التطبيق.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.8f),
                    lineHeight = 18.sp
                )

                Spacer(modifier = Modifier.height(4.dp))

                OutlinedButton(
                    onClick = {
                        runProtectedOwnerAction(
                            title = "التحقق من هوية الأم",
                            subtitle = "استخدمي بصمة الإصبع أو الوجه لتعديل إعدادات حماية المالك",
                            action = onOpenPasswordSetup
                        )
                    },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(44.dp),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Icon(
                        imageVector = Icons.Default.Fingerprint,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp),
                        tint = Teal700
                    )
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(
                        text = "تغيير كلمة مرور الأم (محمي بالبصمة)",
                        style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Bold),
                        color = Teal700
                    )
                }
            }
        }

        if (showPinDialog) {
            AlertDialog(
                onDismissRequest = {
                    showPinDialog = false
                    pinInput = ""
                    pinError = null
                },
                title = {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.Lock,
                            contentDescription = null,
                            tint = Teal700
                        )
                        Text(
                            text = "حماية هاتف الابن",
                            fontWeight = FontWeight.Black,
                            fontSize = 17.sp
                        )
                    }
                },
                text = {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text(
                            text = "⚠️ هذه الحماية مطلوبة لحماية هاتف الابن لمنع الطفل من إغلاق التطبيق أو حذف صلاحياته.",
                            style = MaterialTheme.typography.bodySmall.copy(
                                fontWeight = FontWeight.Bold,
                                color = Teal700
                            ),
                            lineHeight = 18.sp
                        )
                        Text(
                            text = "للمتابعة، يرجى كتابة كلمة مرور الأم المعتمدة:",
                            style = MaterialTheme.typography.bodySmall
                        )
                        OutlinedTextField(
                            value = pinInput,
                            onValueChange = {
                                if (it.length <= 16) {
                                    pinInput = it
                                    pinError = null
                                }
                            },
                            singleLine = true,
                            placeholder = { Text("كلمة مرور الأم") },
                            modifier = Modifier.fillMaxWidth()
                        )
                        if (pinError != null) {
                            Text(
                                text = pinError ?: "",
                                color = CoralPrimary,
                                style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold)
                            )
                        }
                    }
                },
                confirmButton = {
                    Button(
                        onClick = {
                            if (onVerifyMotherPassword(pinInput)) {
                                showPinDialog = false
                                val action = pendingAction
                                pendingAction = null
                                pinInput = ""
                                pinError = null
                                action?.invoke()
                            } else {
                                pinError = "كلمة المرور غير صحيحة. يرجى إدخال كلمة المرور المعتمدة الخاصة بالأم."
                            }
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = Teal700)
                    ) {
                        Text("تأكيد المتابعة")
                    }
                },
                dismissButton = {
                    TextButton(
                        onClick = {
                            showPinDialog = false
                            pinInput = ""
                            pinError = null
                        }
                    ) {
                        Text("إلغاء")
                    }
                }
            )
        }

        // Toggle Button ("إيقاف/تشغيل المراقبة")
        Button(
            onClick = {
                if (isMonitoringActive) {
                    // Stopping monitoring requires Biometric Auth (or Mother PIN fallback)
                    runProtectedOwnerAction(
                        title = "حماية المالك · إيقاف المراقبة",
                        subtitle = "المصادقة ببصمة الإصبع أو الوجه لإيقاف خدمة التتبع",
                        action = { onToggleMonitoring(false) }
                    )
                } else {
                    onToggleMonitoring(true)
                }
            },
            modifier = Modifier
                .fillMaxWidth()
                .height(52.dp),
            shape = RoundedCornerShape(16.dp),
            colors = ButtonDefaults.buttonColors(
                containerColor = if (isMonitoringActive) CoralPrimary else Teal700,
                contentColor = Color.White
            )
        ) {
            Icon(
                imageVector = if (isMonitoringActive) Icons.Default.Pause else Icons.Default.PlayArrow,
                contentDescription = null,
                modifier = Modifier.size(20.dp)
            )
            Spacer(modifier = Modifier.width(8.dp))
            Text(
                text = if (isMonitoringActive) "إيقاف المراقبة (محمي بالبصمة ورمز الأم)" else "تشغيل المراقبة واستئناف التتبع",
                fontWeight = FontWeight.Black,
                fontSize = 15.sp
            )
        }

        // Force Sync Now Button
        OutlinedButton(
            onClick = onForceSyncNow,
            modifier = Modifier
                .fillMaxWidth()
                .height(48.dp),
            shape = RoundedCornerShape(16.dp),
            colors = ButtonDefaults.outlinedButtonColors(contentColor = Teal700)
        ) {
            Icon(
                imageVector = Icons.Default.Refresh,
                contentDescription = null,
                modifier = Modifier.size(18.dp)
            )
            Spacer(modifier = Modifier.width(8.dp))
            Text(
                text = "مزامنة ورفع الموقع الآن فوراً",
                fontWeight = FontWeight.Bold,
                fontSize = 13.sp
            )
        }

        Spacer(modifier = Modifier.height(10.dp))

        // Reset Pairing Option
        TextButton(
            onClick = {
                runProtectedOwnerAction(
                    title = "فك ارتباط الجهاز",
                    subtitle = "المصادقة ببصمة الإصبع أو الوجه لفك ارتباط هاتف الابن",
                    action = onResetPairing
                )
            }
        ) {
            Text(
                text = "🔒 فك ارتباط الجهاز (محمي بالبصمة ورمز الأم)",
                style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.Bold),
                color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.6f)
            )
        }
    }
}
