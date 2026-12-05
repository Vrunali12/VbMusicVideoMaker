package com.vbmusicvideomaker

import android.content.Context
import android.opengl.GLES20
import androidx.media3.common.VideoFrameProcessingException
import androidx.media3.common.util.GlProgram
import androidx.media3.common.util.GlUtil
import androidx.media3.common.util.Size
import androidx.media3.effect.BaseGlShaderProgram
import androidx.media3.effect.GlEffect
import androidx.media3.effect.GlShaderProgram

/**
 * Media3 GlEffect applied per slot to render both the entry transition
 * (matching CompleteVideoPreviewModal/previewVisuals timing and motion)
 * and the slot's color/filter preset natively in OpenGL ES 2.0.
 */
class VbSlotGlEffect(
  private val transitionId: String,
  private val effectId: String,
  private val slotDurationSec: Float,
) : GlEffect {

  override fun isNoOp(inputWidth: Int, inputHeight: Int): Boolean {
    return transitionId == "none" && effectId == "none"
  }

  @Throws(VideoFrameProcessingException::class)
  override fun toGlShaderProgram(context: Context, useHdr: Boolean): GlShaderProgram {
    return VbSlotShaderProgram(
      useHdr = useHdr,
      transitionType = transitionCode(transitionId),
      effectType = effectCode(effectId),
      slotDurationSec = slotDurationSec.coerceAtLeast(0.1f),
    )
  }

  private class VbSlotShaderProgram(
    useHdr: Boolean,
    private val transitionType: Int,
    private val effectType: Int,
    private val slotDurationSec: Float,
  ) : BaseGlShaderProgram(useHdr, /* texturePoolCapacity= */ 1) {

    private var glProgram: GlProgram? = null
    private var width: Int = 1
    private var height: Int = 1

    @Throws(VideoFrameProcessingException::class)
    override fun configure(inputWidth: Int, inputHeight: Int): Size {
      width = inputWidth.coerceAtLeast(1)
      height = inputHeight.coerceAtLeast(1)
      if (glProgram == null) {
        try {
          val program = GlProgram(VERTEX_SHADER, FRAGMENT_SHADER)
          program.setBufferAttribute(
            "aFramePosition",
            GlUtil.getNormalizedCoordinateBounds(),
            GlUtil.HOMOGENEOUS_COORDINATE_VECTOR_SIZE,
          )
          glProgram = program
        } catch (e: GlUtil.GlException) {
          throw VideoFrameProcessingException(e)
        }
      }
      return Size(width, height)
    }

    @Throws(VideoFrameProcessingException::class)
    override fun drawFrame(inputTexId: Int, presentationTimeUs: Long) {
      val program = glProgram ?: return
      try {
        program.use()
        program.setSamplerTexIdUniform("uTexSampler", inputTexId, 0)
        program.setFloatUniform("uTimeSec", presentationTimeUs / 1_000_000f)
        program.setFloatUniform("uDurationSec", slotDurationSec)
        program.setIntUniform("uTransitionType", transitionType)
        program.setIntUniform("uEffectType", effectType)
        program.setFloatUniform("uTexelWidth", 1f / width.toFloat())
        program.setFloatUniform("uTexelHeight", 1f / height.toFloat())
        program.bindAttributesAndUniforms()
        GLES20.glDrawArrays(GLES20.GL_TRIANGLE_STRIP, 0, 4)
        GlUtil.checkGlError()
      } catch (e: GlUtil.GlException) {
        throw VideoFrameProcessingException(e, presentationTimeUs)
      }
    }

    @Throws(VideoFrameProcessingException::class)
    override fun release() {
      super.release()
      try {
        glProgram?.delete()
        glProgram = null
      } catch (e: GlUtil.GlException) {
        throw VideoFrameProcessingException(e)
      }
    }
  }

  companion object {
    private const val TRANSITION_NONE = 0
    private const val TRANSITION_FADE = 1
    private const val TRANSITION_SLIDE_LEFT = 2
    private const val TRANSITION_SLIDE_UP = 3
    private const val TRANSITION_ZOOM_IN = 4
    private const val TRANSITION_ZOOM_OUT = 5
    private const val TRANSITION_BLUR = 6
    private const val TRANSITION_SMOOTH_MOTION = 7
    private const val TRANSITION_WIPE = 8
    private const val TRANSITION_FLASH = 9

    private const val EFFECT_NONE = 0
    private const val EFFECT_CINEMATIC = 1
    private const val EFFECT_GLOW = 2
    private const val EFFECT_LIGHT_LEAK = 3
    private const val EFFECT_VINTAGE = 4
    private const val EFFECT_FLASH = 5
    private const val EFFECT_WARM = 6
    private const val EFFECT_COOL = 7
    private const val EFFECT_BW = 8
    private const val EFFECT_VIBRANT = 9

    fun transitionCode(id: String): Int =
      when (id) {
        "fade" -> TRANSITION_FADE
        "slideLeft" -> TRANSITION_SLIDE_LEFT
        "slideUp" -> TRANSITION_SLIDE_UP
        "zoomIn" -> TRANSITION_ZOOM_IN
        "zoomOut" -> TRANSITION_ZOOM_OUT
        "blur" -> TRANSITION_BLUR
        "smoothMotion" -> TRANSITION_SMOOTH_MOTION
        "wipe" -> TRANSITION_WIPE
        "flash" -> TRANSITION_FLASH
        else -> TRANSITION_NONE
      }

    fun effectCode(id: String): Int =
      when (id) {
        "cinematic" -> EFFECT_CINEMATIC
        "glow" -> EFFECT_GLOW
        "lightLeak" -> EFFECT_LIGHT_LEAK
        "vintage" -> EFFECT_VINTAGE
        "flash" -> EFFECT_FLASH
        "warm" -> EFFECT_WARM
        "cool" -> EFFECT_COOL
        "bw" -> EFFECT_BW
        "vibrant" -> EFFECT_VIBRANT
        else -> EFFECT_NONE
      }

    private const val VERTEX_SHADER = """
      #version 100
      attribute vec4 aFramePosition;
      varying vec2 vTexSamplingCoord;
      void main() {
        gl_Position = aFramePosition;
        vTexSamplingCoord = vec2(aFramePosition.x * 0.5 + 0.5, aFramePosition.y * 0.5 + 0.5);
      }
    """

    private const val FRAGMENT_SHADER = """
      #version 100
      precision mediump float;
      uniform sampler2D uTexSampler;
      uniform float uTimeSec;
      uniform float uDurationSec;
      uniform int uTransitionType;
      uniform int uEffectType;
      uniform float uTexelWidth;
      uniform float uTexelHeight;
      varying vec2 vTexSamplingCoord;

      float easeOutCubic(float t) {
        float inv = 1.0 - clamp(t, 0.0, 1.0);
        return 1.0 - inv * inv * inv;
      }

      vec4 sampleClamped(vec2 uv) {
        if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
          return vec4(0.0, 0.0, 0.0, 1.0);
        }
        return texture2D(uTexSampler, uv);
      }

      void main() {
        float transWin = clamp(uDurationSec * 0.42, 0.28, 0.65);
        float p = clamp(uTimeSec / transWin, 0.0, 1.0);
        float eased = easeOutCubic(p);

        vec2 uv = vTexSamplingCoord;
        float brightnessMul = 1.0;
        float flashAdd = 0.0;
        float maskAlpha = 1.0;

        // 1. Entry transitions
        if (uTransitionType == 1) {
          // Fade in
          brightnessMul = eased;
        } else if (uTransitionType == 2) {
          // Slide Left (moves in from right edge)
          uv.x = uv.x - (1.0 - eased) * 0.35;
          brightnessMul = mix(0.25, 1.0, eased);
        } else if (uTransitionType == 3) {
          // Slide Up (moves in from bottom edge in GL coords)
          uv.y = uv.y + (1.0 - eased) * 0.30;
          brightnessMul = mix(0.25, 1.0, eased);
        } else if (uTransitionType == 4) {
          // Zoom In (1.14 -> 1.0)
          float scale = mix(1.14, 1.0, eased);
          uv = (uv - 0.5) / scale + 0.5;
          brightnessMul = mix(0.45, 1.0, eased);
        } else if (uTransitionType == 5) {
          // Zoom Out (0.86 -> 1.0)
          float scale = mix(0.86, 1.0, eased);
          uv = (uv - 0.5) / scale + 0.5;
          brightnessMul = mix(0.45, 1.0, eased);
        } else if (uTransitionType == 7) {
          // Smooth motion drift across entire slot
          float sp = clamp(uTimeSec / max(uDurationSec, 0.1), 0.0, 1.0);
          float scale = mix(1.03, 1.11, sp);
          uv = (uv - 0.5) / scale + 0.5;
          uv.x += (sp - 0.5) * 0.03;
          brightnessMul = mix(0.4, 1.0, smoothstep(0.0, 0.25, p));
        } else if (uTransitionType == 8) {
          // Horizontal wipe reveal
          if (vTexSamplingCoord.x > eased) {
            maskAlpha = 0.0;
          }
        } else if (uTransitionType == 9) {
          // White beat flash peak near start
          if (p < 0.75) {
            float fp = p / 0.75;
            flashAdd = sin(fp * 3.1415926) * 0.85;
          }
        }

        // Sample texture (with multi-tap blur when transition is blur & p < 1)
        vec4 texColor;
        if (uTransitionType == 6 && p < 0.99) {
          float blurStrength = (1.0 - eased) * 6.0;
          vec2 offX = vec2(uTexelWidth * blurStrength, 0.0);
          vec2 offY = vec2(0.0, uTexelHeight * blurStrength);
          texColor = (
            sampleClamped(uv) * 0.36 +
            sampleClamped(uv + offX) * 0.16 +
            sampleClamped(uv - offX) * 0.16 +
            sampleClamped(uv + offY) * 0.16 +
            sampleClamped(uv - offY) * 0.16
          );
          brightnessMul = mix(0.3, 1.0, eased);
        } else {
          texColor = sampleClamped(uv);
        }

        vec3 col = texColor.rgb * brightnessMul * maskAlpha;
        col = clamp(col + vec3(flashAdd), 0.0, 1.0);

        // 2. Slot visual effects
        float luma = dot(col, vec3(0.299, 0.587, 0.114));
        vec2 centered = vTexSamplingCoord - 0.5;
        float dist = length(centered);

        if (uEffectType == 1) {
          // Cinematic: subtle contrast punch + edge vignette + letterbox feel
          col = clamp((col - 0.5) * 1.12 + 0.5, 0.0, 1.0);
          col *= mix(1.0, 0.62, smoothstep(0.28, 0.76, dist));
          if (abs(vTexSamplingCoord.y - 0.5) > 0.44) {
            col *= 0.12;
          }
        } else if (uEffectType == 2) {
          // Glow / Soft Bloom
          vec2 off = vec2(uTexelWidth * 4.0, uTexelHeight * 4.0);
          vec3 bloom = (
            sampleClamped(uv + vec2(off.x, 0.0)).rgb +
            sampleClamped(uv - vec2(off.x, 0.0)).rgb +
            sampleClamped(uv + vec2(0.0, off.y)).rgb +
            sampleClamped(uv - vec2(0.0, off.y)).rgb
          ) * 0.25;
          col = clamp(col * 0.96 + bloom * 0.24 + vec3(0.04, 0.02, 0.06), 0.0, 1.0);
        } else if (uEffectType == 3) {
          // Light Leak (warm amber + rose corner bloom pulsing subtly over time)
          float pulse = 0.75 + 0.25 * sin(uTimeSec * 2.4);
          float cornerTopRight = smoothstep(0.75, 0.0, length(vTexSamplingCoord - vec2(0.95, 0.92)));
          float cornerBottomLeft = smoothstep(0.70, 0.0, length(vTexSamplingCoord - vec2(0.08, 0.12)));
          vec3 leak = cornerTopRight * vec3(1.0, 0.55, 0.28) * 0.42 * pulse
                    + cornerBottomLeft * vec3(0.95, 0.35, 0.58) * 0.28;
          col = clamp(col + leak, 0.0, 1.0);
        } else if (uEffectType == 4) {
          // Vintage sepia + mild grain + warm vignette
          vec3 sepia = vec3(
            dot(col, vec3(0.393, 0.769, 0.189)),
            dot(col, vec3(0.349, 0.686, 0.168)),
            dot(col, vec3(0.272, 0.534, 0.131))
          );
          col = mix(col, sepia, 0.58);
          col *= mix(1.0, 0.72, smoothstep(0.30, 0.75, dist));
        } else if (uEffectType == 5) {
          // Effect Flash (rhythmic beat strobe)
          float beat = mod(uTimeSec, 0.5);
          if (beat < 0.12) {
            float s = (1.0 - beat / 0.12) * 0.28;
            col = clamp(col + vec3(s), 0.0, 1.0);
          }
        } else if (uEffectType == 6) {
          // Warm golden tint
          col = clamp(vec3(col.r * 1.12 + 0.03, col.g * 1.03 + 0.01, col.b * 0.88), 0.0, 1.0);
        } else if (uEffectType == 7) {
          // Cool slate/cyan tint
          col = clamp(vec3(col.r * 0.88, col.g * 1.02, col.b * 1.16 + 0.03), 0.0, 1.0);
        } else if (uEffectType == 8) {
          // Black & White high contrast
          float bw = clamp((luma - 0.5) * 1.16 + 0.5, 0.0, 1.0);
          col = vec3(bw);
        } else if (uEffectType == 9) {
          // Vibrant saturated pop
          col = clamp(mix(vec3(luma), col, 1.38) * 1.04, 0.0, 1.0);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    """
  }
}
