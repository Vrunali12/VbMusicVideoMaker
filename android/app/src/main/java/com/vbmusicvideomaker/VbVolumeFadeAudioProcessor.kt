package com.vbmusicvideomaker

import androidx.media3.common.C
import androidx.media3.common.audio.AudioProcessor
import androidx.media3.common.audio.AudioProcessor.AudioFormat
import androidx.media3.common.audio.AudioProcessor.UnhandledAudioFormatException
import androidx.media3.common.audio.BaseAudioProcessor
import java.nio.ByteBuffer
import kotlin.math.max
import kotlin.math.min

/**
 * Composition-level Media3 AudioProcessor that applies template/custom music
 * volume (0..1) and a smooth linear fade-out over the trailing fadeOutWindowUs
 * (default 1.5s) of the exported video duration.
 */
class VbVolumeFadeAudioProcessor(
  baseVolume: Float,
  private val totalDurationUs: Long,
  private val fadeInWindowUs: Long = 0L,
  private val fadeOutWindowUs: Long = 1_500_000L,
) : BaseAudioProcessor() {

  private val clampedBaseVolume: Float = max(0f, min(1f, baseVolume))
  private var processedFrames: Long = 0L

  @Throws(UnhandledAudioFormatException::class)
  override fun onConfigure(inputAudioFormat: AudioFormat): AudioFormat {
    if (
      inputAudioFormat.encoding != C.ENCODING_PCM_16BIT &&
      inputAudioFormat.encoding != C.ENCODING_PCM_FLOAT
    ) {
      throw UnhandledAudioFormatException(inputAudioFormat)
    }
    return inputAudioFormat
  }

  override fun queueInput(inputBuffer: ByteBuffer) {
    if (!inputBuffer.hasRemaining()) {
      return
    }

    val channelCount = inputAudioFormat.channelCount
    val sampleRate = inputAudioFormat.sampleRate
    val bytesPerFrame = inputAudioFormat.bytesPerFrame
    if (channelCount <= 0 || sampleRate <= 0 || bytesPerFrame <= 0) {
      val remaining = inputBuffer.remaining()
      val out = replaceOutputBuffer(remaining)
      out.put(inputBuffer)
      out.flip()
      return
    }

    val frameCount = inputBuffer.remaining() / bytesPerFrame
    val outBuffer = replaceOutputBuffer(frameCount * bytesPerFrame)
    val fadeInWin = min(fadeInWindowUs, totalDurationUs)
    val fadeWindow = min(fadeOutWindowUs, totalDurationUs)
    val fadeStartUs = max(0L, totalDurationUs - fadeWindow)

    val isFloat = inputAudioFormat.encoding == C.ENCODING_PCM_FLOAT

    for (frame in 0 until frameCount) {
      val timeUs = (processedFrames * C.MICROS_PER_SECOND) / sampleRate
      val fadeInGain =
        if (fadeInWin > 0L && timeUs < fadeInWin) {
          max(0f, min(1f, timeUs.toFloat() / fadeInWin.toFloat()))
        } else {
          1f
        }
      val fadeOutGain =
        if (fadeWindow > 0L && timeUs >= fadeStartUs) {
          val progress = (timeUs - fadeStartUs).toFloat() / fadeWindow.toFloat()
          max(0f, min(1f, 1f - progress))
        } else {
          1f
        }
      val totalGain = clampedBaseVolume * fadeInGain * fadeOutGain

      for (ch in 0 until channelCount) {
        if (isFloat) {
          val sample = inputBuffer.getFloat()
          val scaled = max(-1f, min(1f, sample * totalGain))
          outBuffer.putFloat(scaled)
        } else {
          val sample = inputBuffer.getShort().toInt()
          val scaled = Math.round(sample * totalGain).coerceIn(
            Short.MIN_VALUE.toInt(),
            Short.MAX_VALUE.toInt(),
          )
          outBuffer.putShort(scaled.toShort())
        }
      }
      processedFrames += 1L
    }

    outBuffer.flip()
  }

  override fun onFlush() {
    processedFrames = 0L
  }

  override fun onReset() {
    processedFrames = 0L
  }
}
