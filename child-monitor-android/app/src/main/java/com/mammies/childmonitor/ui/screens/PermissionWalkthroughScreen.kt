package com.mammies.childmonitor.ui.screens

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import com.mammies.childmonitor.ui.theme.CardBorder
import com.mammies.childmonitor.ui.theme.CoralPrimary
import com.mammies.childmonitor.ui.theme.GreenSuccess
import com.mammies.childmonitor.ui.theme.Teal700

data class PermissionStep(
    val stepIndex: Int,
    val title: String,
    val explanation: String,
    val icon: ImageVector,
    val isGranted: Boolean,
    val isCurrent: Boolean
)

@Composable
fun PermissionWalkthroughScreen(
    onAllPermissionsGranted: () -> Unit
) {
    val context = LocalContext.current
    var refreshTrigger by remember { mutableStateOf(0) }

    fun checkGranted(permission: String): Boolean {
        return ContextCompat.checkSelfPermission(context, permission) == PackageManager.PERMISSION_GRANTED
    }

    val fineLocationGranted = remember(refreshTrigger) {
        checkGranted(Manifest.permission.ACCESS_FINE_LOCATION)
    }

    val backgroundLocationGranted = remember(refreshTrigger) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            checkGranted(Manifest.permission.ACCESS_BACKGROUND_LOCATION)
        } else {
            true
        }
    }

    val notificationGranted = remember(refreshTrigger) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            checkGranted(Manifest.permission.POST_NOTIFICATIONS)
        } else {
            true
        }
    }

    LaunchedEffect(fineLocationGranted, backgroundLocationGranted, notificationGranted) {
        if (fineLocationGranted && backgroundLocationGranted && notificationGranted) {
            onAllPermissionsGranted()
        }
    }

    val locationLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestMultiplePermissions()
    ) {
        refreshTrigger++
    }

    val backgroundLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) {
        refreshTrigger++
    }

    val notificationLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) {
        refreshTrigger++
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .padding(24.dp)
            .verticalScroll(rememberScrollState()),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Spacer(modifier = Modifier.height(16.dp))

        Box(
            modifier = Modifier
                .size(64.dp)
                .clip(CircleShape)
                .background(Teal700.copy(alpha = 0.12f)),
            contentAlignment = Alignment.Center
        ) {
            Icon(
                imageVector = Icons.Default.Shield,
                contentDescription = null,
                tint = Teal700,
                modifier = Modifier.size(36.dp)
            )
        }

        Text(
            text = "إعداد أذونات حماية الطفل",
            style = MaterialTheme.typography.titleLarge.copy(
                fontWeight = FontWeight.Black,
                fontSize = 22.sp
            ),
            textAlign = TextAlign.Center,
            color = MaterialTheme.colorScheme.onBackground
        )

        Text(
            text = "لتطبيق Child Monitor القدرة على حماية طفلكِ ورفع موقعه كل 15 دقيقة لهاتف الأم، يتطلب نظام Android منح 3 أذونات أساسية موضحة بالأسفل خطوة بخطوة:",
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.75f),
            textAlign = TextAlign.Center,
            lineHeight = 20.sp
        )

        Spacer(modifier = Modifier.height(8.dp))

        // Step 1: Fine Location
        PermissionCard(
            stepNumber = 1,
            title = "1. إذن الموقع الدقيق (GPS)",
            explanation = "مطلوب لتحديد إحداثيات خط الطول والعرض بدقة عالية لمعرفة مكان تواجد الطفل على خريطة الأم.",
            icon = Icons.Default.LocationOn,
            isGranted = fineLocationGranted,
            isActionRequired = !fineLocationGranted,
            onActionClick = {
                locationLauncher.launch(
                    arrayOf(
                        Manifest.permission.ACCESS_FINE_LOCATION,
                        Manifest.permission.ACCESS_COARSE_LOCATION
                    )
                )
            }
        )

        // Step 2: Background Location
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            PermissionCard(
                stepNumber = 2,
                title = "2. الموقع طوال الوقت (في الخلفية)",
                explanation = "يسمح للنظام برفع موقع الطفل حتى عندما تكون شاشة الهاتف مغلقة أو التطبيق غير مفتوح.",
                icon = Icons.Default.Shield,
                isGranted = backgroundLocationGranted,
                isActionRequired = fineLocationGranted && !backgroundLocationGranted,
                onActionClick = {
                    backgroundLauncher.launch(Manifest.permission.ACCESS_BACKGROUND_LOCATION)
                }
            )
        }

        // Step 3: Notifications
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            PermissionCard(
                stepNumber = 3,
                title = "3. إشعار الخدمة الدائمة",
                explanation = "ضروري لإبقاء خدمة المراقبة قيد التشغيل ومنع نظام Android من إغلاق التتبع لتوفير الطاقة.",
                icon = Icons.Default.Notifications,
                isGranted = notificationGranted,
                isActionRequired = fineLocationGranted && backgroundLocationGranted && !notificationGranted,
                onActionClick = {
                    notificationLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                }
            )
        }

        Spacer(modifier = Modifier.height(12.dp))

        // Settings Button if user gets stuck
        TextButton(
            onClick = {
                val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                    data = Uri.fromParts("package", context.packageName, null)
                }
                context.startActivity(intent)
            }
        ) {
            Text(
                text = "هل واجهتِ صعوبة؟ افتحي إعدادات التطبيق بالنظام يدوياً",
                style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.Bold),
                color = CoralPrimary
            )
        }
    }
}

@Composable
fun PermissionCard(
    stepNumber: Int,
    title: String,
    explanation: String,
    icon: ImageVector,
    isGranted: Boolean,
    isActionRequired: Boolean,
    onActionClick: () -> Unit
) {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .border(
                width = 1.dp,
                color = if (isGranted) GreenSuccess.copy(alpha = 0.5f) else CardBorder,
                shape = RoundedCornerShape(18.dp)
            ),
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(
            containerColor = if (isGranted) GreenSuccess.copy(alpha = 0.05f) else MaterialTheme.colorScheme.surface
        )
    ) {
        Column(
            modifier = Modifier.padding(18.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Box(
                    modifier = Modifier
                        .size(40.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(
                            if (isGranted) GreenSuccess.copy(alpha = 0.15f) else Teal700.copy(alpha = 0.1f)
                        ),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = if (isGranted) Icons.Default.Check else icon,
                        contentDescription = null,
                        tint = if (isGranted) GreenSuccess else Teal700,
                        modifier = Modifier.size(22.dp)
                    )
                }

                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = title,
                        style = MaterialTheme.typography.titleMedium.copy(
                            fontWeight = FontWeight.Bold,
                            fontSize = 15.sp
                        ),
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    Text(
                        text = if (isGranted) "تم منح الإذن بنجاح ✓" else "مطلوب للحماية",
                        style = MaterialTheme.typography.labelSmall.copy(
                            fontWeight = FontWeight.Bold,
                            color = if (isGranted) GreenSuccess else CoralPrimary
                        )
                    )
                }
            }

            Text(
                text = explanation,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.7f),
                lineHeight = 18.sp
            )

            if (!isGranted) {
                Button(
                    onClick = onActionClick,
                    enabled = isActionRequired,
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = Teal700,
                        contentColor = Color.White
                    )
                ) {
                    Text(
                        text = if (isActionRequired) "منح الإذن الآن" else "أكملي الخطوة السابقة أولاً",
                        fontWeight = FontWeight.Bold,
                        fontSize = 13.sp
                    )
                }
            }
        }
    }
}
