package com.mammies.childmonitor.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

val Teal700 = Color(0xFF0F766E)
val Teal800 = Color(0xFF115E59)
val Teal50 = Color(0xFFF0FDFA)
val CoralPrimary = Color(0xFFB83B5E)
val CoralDark = Color(0xFF9E2F4F)
val BgLight = Color(0xFFFAF8F5)
val SurfaceWhite = Color(0xFFFFFFFF)
val TextDark = Color(0xFF1C1917)
val TextMuted = Color(0xFF78716C)
val GreenSuccess = Color(0xFF16A34A)
val CardBorder = Color(0xFFE7E5E4)

private val LightColorScheme = lightColorScheme(
    primary = Teal700,
    onPrimary = Color.White,
    primaryContainer = Teal50,
    secondary = CoralPrimary,
    onSecondary = Color.White,
    background = BgLight,
    surface = SurfaceWhite,
    onBackground = TextDark,
    onSurface = TextDark
)

private val DarkColorScheme = darkColorScheme(
    primary = Teal700,
    onPrimary = Color.White,
    secondary = CoralPrimary,
    background = Color(0xFF12100F),
    surface = Color(0xFF1B1917),
    onBackground = Color(0xFFF5F5F4),
    onSurface = Color(0xFFF5F5F4)
)

val AppShapes = Shapes(
    small = RoundedCornerShape(8.dp),
    medium = RoundedCornerShape(16.dp),
    large = RoundedCornerShape(24.dp)
)

@Composable
fun ChildMonitorTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit
) {
    val colorScheme = if (darkTheme) DarkColorScheme else LightColorScheme

    MaterialTheme(
        colorScheme = colorScheme,
        shapes = AppShapes,
        content = content
    )
}
