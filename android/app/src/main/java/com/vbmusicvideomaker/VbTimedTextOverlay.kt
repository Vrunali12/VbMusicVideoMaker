package com.vbmusicvideomaker

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import android.os.Build
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import androidx.media3.common.OverlaySettings
import androidx.media3.effect.BitmapOverlay
import androidx.media3.effect.StaticOverlaySettings
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.min

/**
 * Timed text overlay rendered to an anti-aliased Bitmap once and positioned
 * using normalized (0..1) video canvas coordinates (matching React Native Preview),
 * toggled cleanly over [startTimeUs, endTimeUs].
 */
class VbTimedTextOverlay(
  text: String,
  styleName: String,
  positionName: String,
  alignmentName: String,
  colorHex: String,
  backgroundColorStr: String?,
  baseFontSizeSp: Float,
  normalizedX: Float,
  normalizedY: Float,
  private val startTimeUs: Long,
  private val endTimeUs: Long,
  videoWidth: Int,
  videoHeight: Int,
) : BitmapOverlay() {

  private val overlayBitmap: Bitmap
  private val isBitmapDisposed = AtomicBoolean(false)
  private val bgAnchorX: Float
  private val bgAnchorY: Float
  private val hiddenSettings: StaticOverlaySettings =
    StaticOverlaySettings.Builder().setAlphaScale(0f).build()

  init {
    val safeText = if (styleName == "boldReel") text.uppercase() else text
    val shortSide = min(videoWidth, videoHeight).coerceAtLeast(1)
    val scaleFactor = shortSide.toFloat() / 320f
    val textSizePx = (baseFontSizeSp * scaleFactor).coerceIn(14f, shortSide * 0.25f)

    val parsedColor = parseColorSafe(colorHex, Color.WHITE)

    val textPaint = TextPaint(Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG).apply {
      color = parsedColor
      textSize = textSizePx
      typeface =
        when (styleName) {
          "cinematicSerif" -> Typeface.create(Typeface.SERIF, Typeface.ITALIC)
          "minimalTag" -> Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
          "boldReel", "festivePop", "neonGlow" ->
            Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
          else -> Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
        }
      letterSpacing = if (styleName == "boldReel" || styleName == "minimalTag") 0.06f else 0.01f
      when (styleName) {
        "neonGlow" -> {
          setShadowLayer(textSizePx * 0.36f, 0f, 0f, Color.argb(235, 255, 45, 133))
        }
        "cinematicSerif" -> {
          setShadowLayer(textSizePx * 0.18f, 0f, textSizePx * 0.06f, Color.argb(210, 0, 0, 0))
        }
        else -> {
          setShadowLayer(textSizePx * 0.22f, 0f, textSizePx * 0.08f, Color.argb(225, 0, 0, 0))
        }
      }
    }

    val horizontalMargin = (videoWidth * 0.08f).toInt()
    val maxContentWidth = max(120, videoWidth - horizontalMargin * 2)
    val layoutAlign =
      when (alignmentName) {
        "left" -> Layout.Alignment.ALIGN_NORMAL
        "right" -> Layout.Alignment.ALIGN_OPPOSITE
        else -> Layout.Alignment.ALIGN_CENTER
      }

    val probeLayout = buildStaticLayout(safeText, textPaint, maxContentWidth, layoutAlign)
    var maxLineW = 0f
    for (lineIdx in 0 until probeLayout.lineCount) {
      maxLineW = max(maxLineW, probeLayout.getLineWidth(lineIdx))
    }
    val tightWidth = max(48, min(maxContentWidth, ceil(maxLineW.toDouble()).toInt() + 6))
    val layout =
      if (tightWidth < maxContentWidth) {
        buildStaticLayout(safeText, textPaint, tightWidth, layoutAlign)
      } else {
        probeLayout
      }

    val padX = (textSizePx * 0.55f).toInt()
    val padY = (textSizePx * 0.36f).toInt()
    val glowPad = (textSizePx * 0.42f).toInt()
    val bmpWidth = max(64, min(videoWidth, layout.width + padX * 2 + glowPad * 2))
    val bmpHeight = max(
      48,
      min(videoHeight - 16, ceil(layout.height.toDouble()).toInt() + padY * 2 + glowPad * 2),
    )

    overlayBitmap = Bitmap.createBitmap(bmpWidth, bmpHeight, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(overlayBitmap)
    canvas.drawColor(Color.TRANSPARENT)

    val boxRect = RectF(
      glowPad.toFloat(),
      glowPad.toFloat(),
      (bmpWidth - glowPad).toFloat(),
      (bmpHeight - glowPad).toFloat(),
    )

    val resolvedBgColor: Int? =
      when {
        backgroundColorStr == "none" -> null
        !backgroundColorStr.isNullOrBlank() -> parseColorSafe(backgroundColorStr, Color.TRANSPARENT)
        styleName == "minimalTag" -> Color.argb(178, 12, 14, 24)
        styleName == "festivePop" -> Color.argb(188, 255, 45, 133)
        else -> null
      }

    if (resolvedBgColor != null && Color.alpha(resolvedBgColor) > 0) {
      val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = resolvedBgColor
        style = Paint.Style.FILL
      }
      val radius = textSizePx * 0.48f
      canvas.drawRoundRect(boxRect, radius, radius, bgPaint)

      if (backgroundColorStr.isNullOrBlank() && styleName == "minimalTag") {
        val borderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
          color = Color.argb(95, 255, 255, 255)
          style = Paint.Style.STROKE
          strokeWidth = max(2f, scaleFactor * 1.1f)
        }
        canvas.drawRoundRect(boxRect, radius, radius, borderPaint)
      }
    }

    val drawOffsetX = (bmpWidth - layout.width) / 2f
    val drawOffsetY = (bmpHeight - layout.height) / 2f
    canvas.save()
    canvas.translate(drawOffsetX, drawOffsetY)
    layout.draw(canvas)
    canvas.restore()

    val safeNormX = normalizedX.coerceIn(0.04f, 0.96f)
    val fallbackNormY =
      when (positionName) {
        "top" -> 0.16f
        "bottom" -> 0.82f
        else -> 0.50f
      }
    val safeNormY =
      if (normalizedY.isFinite()) normalizedY.coerceIn(0.04f, 0.96f) else fallbackNormY

    // Clamp NDC slightly away from extreme edge if needed while honoring normalized center
    val halfWidthNdc = (bmpWidth.toFloat() / videoWidth.toFloat()).coerceIn(0f, 0.95f)
    val halfHeightNdc = (bmpHeight.toFloat() / videoHeight.toFloat()).coerceIn(0f, 0.95f)
    val rawAnchorX = safeNormX * 2f - 1f
    val rawAnchorY = 1f - safeNormY * 2f

    bgAnchorX = rawAnchorX.coerceIn(-(1f - halfWidthNdc).coerceAtLeast(0f), (1f - halfWidthNdc).coerceAtLeast(0f))
    bgAnchorY = rawAnchorY.coerceIn(-(1f - halfHeightNdc).coerceAtLeast(0f), (1f - halfHeightNdc).coerceAtLeast(0f))
  }

  override fun getBitmap(presentationTimeUs: Long): Bitmap {
    return overlayBitmap
  }

  override fun getOverlaySettings(presentationTimeUs: Long): OverlaySettings {
    if (presentationTimeUs < startTimeUs || presentationTimeUs > endTimeUs) {
      return hiddenSettings
    }
    val fadeWindowUs = min(220_000L, max(1L, (endTimeUs - startTimeUs) / 4L))
    val fadeIn = ((presentationTimeUs - startTimeUs).toFloat() / fadeWindowUs.toFloat()).coerceIn(0f, 1f)
    val fadeOut = ((endTimeUs - presentationTimeUs).toFloat() / fadeWindowUs.toFloat()).coerceIn(0f, 1f)
    val alpha = min(fadeIn, fadeOut).coerceIn(0f, 1f)

    return StaticOverlaySettings.Builder()
      .setAlphaScale(alpha)
      .setBackgroundFrameAnchor(bgAnchorX, bgAnchorY)
      .setOverlayFrameAnchor(0f, 0f)
      .build()
  }

  override fun release() {
    // Release only Media3's GL texture state here. Media3 may release and
    // re-instantiate OverlayShaderProgram across items in a Composition while
    // keeping this BitmapOverlay instance; the exporter owns Bitmap disposal.
    super.release()
  }

  /**
   * Explicitly recycles the backing Bitmap once the full Transformer export
   * job has completed, failed, or been cancelled.
   */
  fun disposeBitmap() {
    if (isBitmapDisposed.compareAndSet(false, true)) {
      if (!overlayBitmap.isRecycled) {
        overlayBitmap.recycle()
      }
    }
  }

  companion object {
    private fun buildStaticLayout(
      text: String,
      paint: TextPaint,
      width: Int,
      align: Layout.Alignment,
    ): StaticLayout {
      return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        StaticLayout.Builder.obtain(text, 0, text.length, paint, width)
          .setAlignment(align)
          .setLineSpacing(0f, 1.15f)
          .setIncludePad(true)
          .build()
      } else {
        @Suppress("DEPRECATION")
        StaticLayout(text, paint, width, align, 1.15f, 0f, true)
      }
    }

    private fun parseColorSafe(raw: String, fallback: Int): Int {
      val trimmed = raw.trim()
      if (trimmed.startsWith("rgba(", ignoreCase = true) && trimmed.endsWith(")")) {
        val parts = trimmed.substring(5, trimmed.length - 1).split(",")
        if (parts.size == 4) {
          val r = parts[0].trim().toFloatOrNull()?.toInt()?.coerceIn(0, 255) ?: 0
          val g = parts[1].trim().toFloatOrNull()?.toInt()?.coerceIn(0, 255) ?: 0
          val b = parts[2].trim().toFloatOrNull()?.toInt()?.coerceIn(0, 255) ?: 0
          val aFloat = parts[3].trim().toFloatOrNull()?.coerceIn(0f, 1f) ?: 1f
          return Color.argb((aFloat * 255f).toInt().coerceIn(0, 255), r, g, b)
        }
      }
      if (trimmed.startsWith("rgb(", ignoreCase = true) && trimmed.endsWith(")")) {
        val parts = trimmed.substring(4, trimmed.length - 1).split(",")
        if (parts.size == 3) {
          val r = parts[0].trim().toFloatOrNull()?.toInt()?.coerceIn(0, 255) ?: 0
          val g = parts[1].trim().toFloatOrNull()?.toInt()?.coerceIn(0, 255) ?: 0
          val b = parts[2].trim().toFloatOrNull()?.toInt()?.coerceIn(0, 255) ?: 0
          return Color.rgb(r, g, b)
        }
      }
      return try {
        Color.parseColor(trimmed)
      } catch (_: IllegalArgumentException) {
        fallback
      }
    }
  }
}
