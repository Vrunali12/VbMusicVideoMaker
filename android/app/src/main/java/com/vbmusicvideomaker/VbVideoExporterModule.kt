package com.vbmusicvideomaker

import android.Manifest
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Matrix
import android.graphics.Paint
import android.media.ExifInterface
import android.media.MediaMetadataRetriever
import android.media.MediaScannerConnection
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.os.StatFs
import android.provider.MediaStore
import android.util.Log
import android.webkit.MimeTypeMap
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.media3.common.C
import androidx.media3.common.Effect
import androidx.media3.common.Format
import androidx.media3.common.MediaItem
import androidx.media3.common.MimeTypes
import androidx.media3.common.audio.AudioProcessor
import androidx.media3.common.util.Clock
import androidx.media3.effect.OverlayEffect
import androidx.media3.effect.Presentation
import androidx.media3.transformer.AssetLoader
import androidx.media3.transformer.Composition
import androidx.media3.transformer.DefaultAssetLoaderFactory
import androidx.media3.transformer.DefaultDecoderFactory
import androidx.media3.transformer.EditedMediaItem
import androidx.media3.transformer.EditedMediaItemSequence
import androidx.media3.transformer.Effects
import androidx.media3.transformer.ExportException
import androidx.media3.transformer.ExportResult
import androidx.media3.transformer.ProgressHolder
import androidx.media3.transformer.SampleConsumer
import androidx.media3.transformer.Transformer
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.LifecycleEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.io.InputStream
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicLong
import kotlin.math.max
import kotlin.math.min

class VbVideoExporterModule(
  private val reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext), LifecycleEventListener {

  private val mainHandler = Handler(Looper.getMainLooper())
  private val prepExecutor = Executors.newSingleThreadExecutor()
  private val isExporting = AtomicBoolean(false)
  private val isCancelled = AtomicBoolean(false)
  private val exportSessionSeq = AtomicLong(0L)
  @Volatile
  private var currentSessionId: Long = 0L

  private var activeTransformer: Transformer? = null
  private var activePromise: Promise? = null
  private var activeWorkDir: File? = null
  private var activeTempOutputFile: File? = null
  private val activeTextOverlays = ArrayList<VbTimedTextOverlay>()
  private var progressRunnable: Runnable? = null
  @Volatile
  private var lastLoadingAssetSummary: String = "none"

  init {
    reactContext.addLifecycleEventListener(this)
  }

  override fun getName(): String = "VbVideoExporterModule"

  @ReactMethod
  fun addListener(eventName: String) {
    // Required for React Native NativeEventEmitter
  }

  @ReactMethod
  fun removeListeners(count: Int) {
    // Required for React Native NativeEventEmitter
  }

  @ReactMethod
  fun exportTemplateVideo(config: ReadableMap, promise: Promise) {
    if (!isExporting.compareAndSet(false, true)) {
      promise.reject(
        "EXPORT_IN_PROGRESS",
        "Another MP4 export is already running. Please wait or cancel it first.",
      )
      return
    }

    isCancelled.set(false)
    val sessionId = exportSessionSeq.incrementAndGet()
    currentSessionId = sessionId
    activePromise = promise

    val slotsArray = config.getArray("slots")
    if (slotsArray == null || slotsArray.size() == 0) {
      finishWithError("INVALID_CONFIG", "No slots provided for MP4 export.", sessionId)
      return
    }

    val width = config.getInt("width").coerceAtLeast(360)
    val height = config.getInt("height").coerceAtLeast(360)
    val fps = if (config.hasKey("fps")) config.getInt("fps").coerceIn(24, 30) else 30
    val title = config.getString("title")?.takeIf { it.isNotBlank() } ?: "VB_Music_Video"
    val musicMap = if (config.hasKey("music") && !config.isNull("music")) config.getMap("music") else null
    val overlaysArray = if (config.hasKey("textOverlays")) config.getArray("textOverlays") else null

    val exportRoot = File(reactContext.cacheDir, "exports")
    exportRoot.mkdirs()

    if (!hasSufficientStorage(exportRoot, 60L * 1024L * 1024L)) {
      finishWithError(
        "INSUFFICIENT_STORAGE",
        "Not enough free storage space to render MP4 video. Please free at least 60 MB and try again.",
        sessionId,
      )
      return
    }

    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
      val granted = ContextCompat.checkSelfPermission(
        reactContext,
        Manifest.permission.WRITE_EXTERNAL_STORAGE,
      ) == PackageManager.PERMISSION_GRANTED
      if (!granted) {
        finishWithError(
          "STORAGE_PERMISSION_DENIED",
          "Storage permission is required to save videos to Gallery on this Android version.",
          sessionId,
        )
        return
      }
    }

    val workDir = File(exportRoot, "job_${System.currentTimeMillis()}")
    workDir.mkdirs()
    activeWorkDir = workDir

    val safeBaseName = sanitizeFileName(title)
    val timestamp = System.currentTimeMillis()
    val displayFileName = "${safeBaseName}_${timestamp}.mp4"
    val tempMp4File = File(workDir, "render_output.mp4")
    activeTempOutputFile = tempMp4File

    emitProgress(2, "Preparing template media...")

    prepExecutor.execute {
      try {
        val preparedVisualItems = ArrayList<EditedMediaItem>()
        var totalDurationUs = 0L
        var anyVideoSlot = false
        val hasMusic = musicMap != null

        val slotCount = slotsArray.size()
        for (i in 0 until slotCount) {
          if (!isSessionActive(sessionId)) {
            cancelCleanupAndReject(sessionId)
            return@execute
          }

          val slotMap = slotsArray.getMap(i)
            ?: throw IllegalStateException("Slot $i configuration is missing.")
          val slotKind = slotMap.getString("mediaKind") ?: "photo"
          val uriString = slotMap.getString("mediaUri")
            ?: throw IllegalStateException("Slot ${i + 1} is missing media.")
          val durationSec = slotMap.getDouble("durationSec").toFloat().coerceAtLeast(0.4f)
          val slotDurationMs = Math.round(durationSec * 1000.0).coerceAtLeast(400L)
          val slotDurationUs = slotDurationMs * 1000L
          val transition = slotMap.getString("transition") ?: "none"
          val effect = slotMap.getString("effect") ?: "none"

          totalDurationUs += slotDurationUs

          val prepPercent = 2 + (((i + 1).toFloat() / slotCount.toFloat()) * 10f).toInt()
          emitProgress(prepPercent, "Preparing clip ${i + 1} of $slotCount...")

          if (slotKind == "photo") {
            val scaledJpeg = prepareScaledPhotoFile(
              uriString = uriString,
              outFile = File(workDir, "slot_photo_${i}.jpg"),
              targetWidth = width,
              targetHeight = height,
            )
            val effectsList = ArrayList<Effect>().apply {
              add(
                Presentation.createForWidthAndHeight(
                  width,
                  height,
                  Presentation.LAYOUT_SCALE_TO_FIT_WITH_CROP,
                ),
              )
              val glEffect = VbSlotGlEffect(transition, effect, durationSec)
              if (!glEffect.isNoOp(width, height)) {
                add(glEffect)
              }
            }
            val imageMediaItem = MediaItem.Builder()
              .setUri(Uri.fromFile(scaledJpeg))
              .setImageDurationMs(slotDurationMs)
              .build()
            val item = EditedMediaItem.Builder(imageMediaItem)
              .setDurationUs(slotDurationUs)
              .setFrameRate(fps)
              .setEffects(Effects(emptyList(), effectsList))
              .build()
            preparedVisualItems.add(item)
          } else {
            anyVideoSlot = true
            val resolvedVideoUri = resolvePlayableVideoUri(
              uriString = uriString,
              fallbackFile = File(workDir, "slot_video_${i}.mp4"),
            )
            val sourceDurationMs = probeVideoDurationMs(resolvedVideoUri)
            val targetDurationMs = (durationSec * 1000f).toLong().coerceAtLeast(400L)

            if (sourceDurationMs <= 0L || sourceDurationMs >= targetDurationMs) {
              val clippedItem = MediaItem.Builder()
                .setUri(resolvedVideoUri)
                .setClippingConfiguration(
                  MediaItem.ClippingConfiguration.Builder()
                    .setStartPositionMs(0L)
                    .setEndPositionMs(targetDurationMs)
                    .build(),
                )
                .build()
              val effectsList = buildVideoEffects(width, height, transition, effect, durationSec)
              preparedVisualItems.add(
                EditedMediaItem.Builder(clippedItem)
                  .setRemoveAudio(hasMusic)
                  .setEffects(Effects(emptyList(), effectsList))
                  .build(),
              )
            } else {
              // Loop shorter video cleanly to fill the configured slot duration
              var remainingMs = targetDurationMs
              var passIndex = 0
              while (remainingMs > 0L) {
                val segmentMs = min(sourceDurationMs, remainingMs)
                if (segmentMs < 150L && passIndex > 0) {
                  break
                }
                val segDurationSec = segmentMs / 1000f
                val passTransition = if (passIndex == 0) transition else "none"
                val clippedItem = MediaItem.Builder()
                  .setUri(resolvedVideoUri)
                  .setClippingConfiguration(
                    MediaItem.ClippingConfiguration.Builder()
                      .setStartPositionMs(0L)
                      .setEndPositionMs(segmentMs)
                      .build(),
                  )
                  .build()
                val effectsList = buildVideoEffects(
                  width,
                  height,
                  passTransition,
                  effect,
                  segDurationSec,
                )
                preparedVisualItems.add(
                  EditedMediaItem.Builder(clippedItem)
                    .setRemoveAudio(hasMusic)
                    .setEffects(Effects(emptyList(), effectsList))
                    .build(),
                )
                remainingMs -= segmentMs
                passIndex += 1
                if (passIndex > 12) break
              }
            }
          }
        }

        if (!isSessionActive(sessionId)) {
          cancelCleanupAndReject(sessionId)
          return@execute
        }

        // Prepare audio sequence if background music is selected
        var audioSequence: EditedMediaItemSequence? = null
        val compositionAudioProcessors = ArrayList<AudioProcessor>()

        if (musicMap != null) {
          emitProgress(13, "Preparing music track...")
          val musicFile = resolveMusicFile(musicMap, File(workDir, "bgm_audio"))
          val volume = if (musicMap.hasKey("volume")) {
            musicMap.getDouble("volume").toFloat().coerceIn(0f, 1f)
          } else {
            0.85f
          }
          val fadeIn = musicMap.hasKey("fadeIn") && musicMap.getBoolean("fadeIn")
          val fadeInWindowUs = if (fadeIn) 1_000_000L else 0L
          val fadeOut = !musicMap.hasKey("fadeOut") || musicMap.getBoolean("fadeOut")
          val fadeWindowUs = if (fadeOut) 1_500_000L else 0L

          compositionAudioProcessors.add(
            VbVolumeFadeAudioProcessor(
              baseVolume = volume,
              totalDurationUs = totalDurationUs,
              fadeInWindowUs = fadeInWindowUs,
              fadeOutWindowUs = fadeWindowUs,
            ),
          )

          val audioEditedItem = EditedMediaItem.Builder(MediaItem.fromUri(Uri.fromFile(musicFile)))
            .setRemoveVideo(true)
            .build()

          audioSequence = EditedMediaItemSequence.Builder(setOf(C.TRACK_TYPE_AUDIO))
            .addItem(audioEditedItem)
            .setIsLooping(true)
            .build()
        }

        // Prepare timed text overlays at composition level
        val compositionVideoEffects = ArrayList<Effect>()
        if (overlaysArray != null && overlaysArray.size() > 0) {
          val textOverlays = ArrayList<VbTimedTextOverlay>()
          for (j in 0 until overlaysArray.size()) {
            val ov = overlaysArray.getMap(j) ?: continue
            val text = ov.getString("text")?.trim() ?: ""
            if (text.isEmpty()) continue
            val startUs = (ov.getDouble("startTimeSec") * 1_000_000.0).toLong().coerceAtLeast(0L)
            val endUs = (ov.getDouble("endTimeSec") * 1_000_000.0).toLong().coerceAtLeast(startUs + 200_000L)
            val fontSize = if (ov.hasKey("fontSize")) ov.getDouble("fontSize").toFloat() else 22f
            val posName = ov.getString("position") ?: "center"
            val normX = if (ov.hasKey("x")) ov.getDouble("x").toFloat() else 0.5f
            val defaultNormY =
              when (posName) {
                "top" -> 0.16f
                "bottom" -> 0.82f
                else -> 0.50f
              }
            val normY = if (ov.hasKey("y")) ov.getDouble("y").toFloat() else defaultNormY
            val bgColor =
              if (ov.hasKey("backgroundColor") && !ov.isNull("backgroundColor")) {
                ov.getString("backgroundColor")
              } else {
                null
              }
            Log.i(
              DEBUG_TAG,
              "textOverlay[$j]: x=$normX y=$normY fontSize=$fontSize style=${ov.getString("style")} " +
                "time=${startUs / 1000}..${endUs / 1000}ms hasBg=${!bgColor.isNullOrBlank()}",
            )
            textOverlays.add(
              VbTimedTextOverlay(
                text = text,
                styleName = ov.getString("style") ?: "boldReel",
                positionName = posName,
                alignmentName = ov.getString("alignment") ?: "center",
                colorHex = ov.getString("color") ?: "#FFFFFF",
                backgroundColorStr = bgColor,
                baseFontSizeSp = fontSize,
                normalizedX = normX,
                normalizedY = normY,
                startTimeUs = startUs,
                endTimeUs = endUs,
                videoWidth = width,
                videoHeight = height,
              ),
            )
          }
          if (textOverlays.isNotEmpty()) {
            synchronized(activeTextOverlays) {
              activeTextOverlays.clear()
              activeTextOverlays.addAll(textOverlays)
            }
            Log.i(
              DEBUG_TAG,
              "Created ${textOverlays.size} VbTimedTextOverlay bitmap(s) for composition",
            )
            compositionVideoEffects.add(OverlayEffect(textOverlays.toList()))
          }
        }

        emitProgress(15, "Preparing composition (${preparedVisualItems.size} visual items)...")
        Log.i(
          DEBUG_TAG,
          "export config: target=${width}x${height} fps=$fps slotCount=$slotCount " +
            "preparedVisualCount=${preparedVisualItems.size} hasMusic=$hasMusic " +
            "anyVideoSlot=$anyVideoSlot overlayCount=${compositionVideoEffects.size} " +
            "totalDurationUs=$totalDurationUs",
        )
        preparedVisualItems.forEachIndexed { idx, item ->
          val lc = item.mediaItem.localConfiguration
          Log.i(
            DEBUG_TAG,
            "visualItem[$idx]: uri=${sanitizeUriForLog(lc?.uri)} mime=${describeUriMime(lc?.uri, lc?.mimeType)} " +
              "imageDurationMs=${lc?.imageDurationMs} durationUs=${item.durationUs} fps=${item.frameRate} " +
              "removeAudio=${item.removeAudio} removeVideo=${item.removeVideo} " +
              "clipStartMs=${item.mediaItem.clippingConfiguration.startPositionMs} " +
              "clipEndMs=${item.mediaItem.clippingConfiguration.endPositionMs} effects=${item.effects.videoEffects.size}",
          )
        }
        if (audioSequence != null) {
          audioSequence.editedMediaItems.forEachIndexed { idx, item ->
            val lc = item.mediaItem.localConfiguration
            Log.i(
              DEBUG_TAG,
              "audioItem[$idx]: uri=${sanitizeUriForLog(lc?.uri)} mime=${describeUriMime(lc?.uri, lc?.mimeType)} " +
                "durationUs=${item.durationUs} removeAudio=${item.removeAudio} removeVideo=${item.removeVideo} looping=true",
            )
          }
        }

        val visualTrackTypes =
          if (!hasMusic && anyVideoSlot) {
            setOf(C.TRACK_TYPE_VIDEO, C.TRACK_TYPE_AUDIO)
          } else {
            setOf(C.TRACK_TYPE_VIDEO)
          }
        Log.i(
          DEBUG_TAG,
          "visualSequence trackTypes=$visualTrackTypes forceAudioTrack=${!hasMusic && anyVideoSlot}",
        )
        val visualSeqBuilder = EditedMediaItemSequence.Builder(visualTrackTypes)
          .addItems(preparedVisualItems)
        if (!hasMusic && anyVideoSlot) {
          visualSeqBuilder.experimentalSetForceAudioTrack(true)
        }
        val visualSequence = visualSeqBuilder.build()

        val sequences = ArrayList<EditedMediaItemSequence>().apply {
          add(visualSequence)
          if (audioSequence != null) {
            add(audioSequence)
          }
        }

        val composition = Composition.Builder(sequences)
          .setEffects(Effects(compositionAudioProcessors, compositionVideoEffects))
          .build()

        mainHandler.post {
          if (!isSessionActive(sessionId)) {
            cancelCleanupAndReject(sessionId)
            return@post
          }
          startMedia3Transformer(
            sessionId = sessionId,
            composition = composition,
            tempMp4File = tempMp4File,
            displayFileName = displayFileName,
            title = title,
            width = width,
            height = height,
            expectedDurationSec = totalDurationUs / 1_000_000.0,
          )
        }
      } catch (e: Exception) {
        logThrowable("PREPARE_FAILED", e, lastLoadingAssetSummary)
        finishWithError(
          "PREPARE_FAILED",
          e.message ?: "Failed to prepare media clips for MP4 export.",
          sessionId,
        )
      }
    }
  }

  private fun isSessionActive(sessionId: Long): Boolean {
    return currentSessionId == sessionId && !isCancelled.get()
  }

  private fun startMedia3Transformer(
    sessionId: Long,
    composition: Composition,
    tempMp4File: File,
    displayFileName: String,
    title: String,
    width: Int,
    height: Int,
    expectedDurationSec: Double,
  ) {
    try {
      emitProgress(15, "Rendering MP4 video on device...")
      val progressHolder = ProgressHolder()
      lastLoadingAssetSummary = "initializing"

      val baseAssetLoaderFactory = DefaultAssetLoaderFactory(
        reactContext,
        DefaultDecoderFactory.Builder(reactContext).build(),
        Clock.DEFAULT,
        null,
      )
      val diagnosticAssetLoaderFactory = DiagnosticAssetLoaderFactory(baseAssetLoaderFactory)

      val transformerBuilder = Transformer.Builder(reactContext)
        .setLooper(Looper.getMainLooper())
        .setAssetLoaderFactory(diagnosticAssetLoaderFactory)
        .setVideoMimeType(MimeTypes.VIDEO_H264)
        .setAudioMimeType(MimeTypes.AUDIO_AAC)

      val listener = object : Transformer.Listener {
        override fun onCompleted(composition: Composition, exportResult: ExportResult) {
          stopProgressPolling()
          activeTransformer = null
          Log.i(
            DEBUG_TAG,
            "Transformer.onCompleted: durationMs=${exportResult.approximateDurationMs} " +
              "sizeBytes=${exportResult.fileSizeBytes} video=${exportResult.width}x${exportResult.height} " +
              "videoMime=${exportResult.videoMimeType} audioMime=${exportResult.audioMimeType}",
          )

          if (!isSessionActive(sessionId)) {
            cancelCleanupAndReject(sessionId)
            return
          }

          emitProgress(97, "Saving MP4 to Gallery...")
          prepExecutor.execute {
            try {
              if (!isSessionActive(sessionId)) {
                cancelCleanupAndReject(sessionId)
                return@execute
              }
              val savedInfo = saveMp4ToGallery(tempMp4File, displayFileName)
              val resultMap = Arguments.createMap().apply {
                putString("uri", savedInfo.contentUri)
                putString("filePath", savedInfo.displayPath)
                putString("fileName", displayFileName)
                putString("title", title)
                putInt("width", if (exportResult.width > 0) exportResult.width else width)
                putInt("height", if (exportResult.height > 0) exportResult.height else height)
                putDouble(
                  "durationSec",
                  if (exportResult.durationMs > 0L) exportResult.durationMs / 1000.0 else expectedDurationSec,
                )
                putDouble(
                  "fileSizeBytes",
                  if (exportResult.fileSizeBytes > 0L) {
                    exportResult.fileSizeBytes.toDouble()
                  } else {
                    tempMp4File.length().toDouble()
                  },
                )
              }
              emitProgress(100, "Export complete!")
              finishWithSuccess(resultMap, sessionId)
            } catch (e: Exception) {
              finishWithError(
                "GALLERY_SAVE_FAILED",
                e.message ?: "Rendered MP4 but could not save to Gallery.",
                sessionId,
              )
            }
          }
        }

        override fun onError(
          composition: Composition,
          exportResult: ExportResult,
          exportException: ExportException,
        ) {
          stopProgressPolling()
          activeTransformer = null
          if (!isSessionActive(sessionId)) {
            cancelCleanupAndReject(sessionId)
            return
          }
          val codeName = exportException.errorCodeName
          Log.e(
            DEBUG_TAG,
            "Transformer.Listener.onError: errorCodeName=$codeName errorCode=${exportException.errorCode} " +
              "timestampMs=${exportException.timestampMs} message=${exportException.message} " +
              "lastAsset=[$lastLoadingAssetSummary] exportResult(videoMime=${exportResult.videoMimeType}, " +
              "audioMime=${exportResult.audioMimeType}, frames=${exportResult.videoFrameCount}, " +
              "durationMs=${exportResult.approximateDurationMs})",
          )
          logThrowable("Transformer.Listener.onError", exportException, lastLoadingAssetSummary)
          finishWithError(
            "EXPORT_FAILED_$codeName",
            exportException.localizedMessage
              ?: "MP4 rendering failed ($codeName).",
            sessionId,
          )
        }
      }

      val transformer = transformerBuilder
        .addListener(listener)
        .build()

      activeTransformer = transformer
      Log.i(
        DEBUG_TAG,
        "Starting Transformer -> tempOutput=${tempMp4File.name} (exists=${tempMp4File.parentFile?.exists()})",
      )
      transformer.start(composition, tempMp4File.absolutePath)

      val runnable = object : Runnable {
        override fun run() {
          val current = activeTransformer ?: return
          if (!isSessionActive(sessionId) || !isExporting.get()) return
          val state = current.getProgress(progressHolder)
          if (state == Transformer.PROGRESS_STATE_AVAILABLE) {
            val mappedProgress = 15 + ((progressHolder.progress.coerceIn(0, 100) / 100f) * 80f).toInt()
            emitProgress(mappedProgress, "Rendering MP4 video ($mappedProgress%)...")
          }
          mainHandler.postDelayed(this, 150L)
        }
      }
      progressRunnable = runnable
      mainHandler.postDelayed(runnable, 150L)
    } catch (e: Exception) {
      logThrowable("TRANSFORMER_START_FAILED", e, lastLoadingAssetSummary)
      finishWithError(
        "TRANSFORMER_START_FAILED",
        e.message ?: "Unable to start Media3 Transformer.",
        sessionId,
      )
    }
  }

  @ReactMethod
  fun cancelExport(promise: Promise) {
    if (!isExporting.get()) {
      promise.resolve(false)
      return
    }
    val cancelledSessionId = currentSessionId
    isCancelled.set(true)
    mainHandler.post {
      stopProgressPolling()
      try {
        activeTransformer?.cancel()
      } catch (_: Exception) {
      }
      activeTransformer = null
      cancelCleanupAndReject(cancelledSessionId)
      promise.resolve(true)
    }
  }

  @ReactMethod
  fun shareExportedVideo(uriString: String, title: String?, promise: Promise) {
    try {
      val shareUri = resolveShareableUri(uriString)
      val intent = Intent(Intent.ACTION_SEND).apply {
        type = "video/mp4"
        putExtra(Intent.EXTRA_STREAM, shareUri)
        if (!title.isNullOrBlank()) {
          putExtra(Intent.EXTRA_SUBJECT, title)
        }
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      }
      val chooser = Intent.createChooser(intent, "Share Video")
      val hostActivity = reactContext.currentActivity
      if (hostActivity != null) {
        hostActivity.startActivity(chooser)
      } else {
        chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        reactContext.startActivity(chooser)
      }
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("SHARE_FAILED", e.message ?: "Could not open Android share sheet.", e)
    }
  }

  private fun resolveShareableUri(uriString: String): Uri {
    val parsed = Uri.parse(uriString)
    if (parsed.scheme == "content") {
      return parsed
    }
    val file =
      if (parsed.scheme == "file" && parsed.path != null) {
        File(parsed.path!!)
      } else {
        File(uriString)
      }
    if (!file.exists()) {
      throw IllegalStateException("Exported video file could not be found for sharing.")
    }
    return FileProvider.getUriForFile(
      reactContext,
      "${reactContext.packageName}.vbfileprovider",
      file,
    )
  }

  private fun buildVideoEffects(
    width: Int,
    height: Int,
    transition: String,
    effect: String,
    durationSec: Float,
  ): List<Effect> {
    val list = ArrayList<Effect>()
    list.add(
      Presentation.createForWidthAndHeight(
        width,
        height,
        Presentation.LAYOUT_SCALE_TO_FIT_WITH_CROP,
      ),
    )
    val glEffect = VbSlotGlEffect(transition, effect, durationSec)
    if (!glEffect.isNoOp(width, height)) {
      list.add(glEffect)
    }
    return list
  }

  private fun prepareScaledPhotoFile(
    uriString: String,
    outFile: File,
    targetWidth: Int,
    targetHeight: Int,
  ): File {
    val uri = Uri.parse(uriString)
    val orientation = readExifOrientation(uri)

    val boundsOptions = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    openUriInputStream(uri)?.use { stream ->
      BitmapFactory.decodeStream(stream, null, boundsOptions)
    }
    val rawW = boundsOptions.outWidth
    val rawH = boundsOptions.outHeight
    if (rawW <= 0 || rawH <= 0) {
      throw IllegalStateException("Unable to decode image dimensions for $uriString")
    }

    val swapDims = orientation == ExifInterface.ORIENTATION_ROTATE_90 ||
      orientation == ExifInterface.ORIENTATION_ROTATE_270 ||
      orientation == ExifInterface.ORIENTATION_TRANSPOSE ||
      orientation == ExifInterface.ORIENTATION_TRANSVERSE
    val orientedW = if (swapDims) rawH else rawW
    val orientedH = if (swapDims) rawW else rawH

    var sampleSize = 1
    while (orientedW / (sampleSize * 2) >= targetWidth &&
      orientedH / (sampleSize * 2) >= targetHeight
    ) {
      sampleSize *= 2
    }

    val decodeOptions = BitmapFactory.Options().apply {
      inSampleSize = sampleSize
      inPreferredConfig = Bitmap.Config.ARGB_8888
    }
    val decoded = openUriInputStream(uri)?.use { stream ->
      BitmapFactory.decodeStream(stream, null, decodeOptions)
    } ?: throw IllegalStateException("Failed to decode image $uriString")

    val rotated = applyExifTransform(decoded, orientation)
    if (rotated !== decoded && !decoded.isRecycled) {
      decoded.recycle()
    }

    val outputBitmap = Bitmap.createBitmap(targetWidth, targetHeight, Bitmap.Config.ARGB_8888)
    try {
      val canvas = Canvas(outputBitmap)
      canvas.drawColor(android.graphics.Color.BLACK)
      val scale = max(
        targetWidth.toFloat() / rotated.width.toFloat(),
        targetHeight.toFloat() / rotated.height.toFloat(),
      )
      val scaledW = rotated.width * scale
      val scaledH = rotated.height * scale
      val dx = (targetWidth - scaledW) / 2f
      val dy = (targetHeight - scaledH) / 2f

      val matrix = Matrix().apply {
        postScale(scale, scale)
        postTranslate(dx, dy)
      }
      val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
      canvas.drawBitmap(rotated, matrix, paint)
      FileOutputStream(outFile).use { fos ->
        outputBitmap.compress(Bitmap.CompressFormat.JPEG, 94, fos)
      }
      return outFile
    } finally {
      if (!rotated.isRecycled) {
        rotated.recycle()
      }
      if (!outputBitmap.isRecycled) {
        outputBitmap.recycle()
      }
    }
  }

  private fun readExifOrientation(uri: Uri): Int {
    return try {
      openUriInputStream(uri)?.use { stream ->
        ExifInterface(stream).getAttributeInt(
          ExifInterface.TAG_ORIENTATION,
          ExifInterface.ORIENTATION_NORMAL,
        )
      } ?: ExifInterface.ORIENTATION_NORMAL
    } catch (_: Exception) {
      ExifInterface.ORIENTATION_NORMAL
    }
  }

  private fun applyExifTransform(bitmap: Bitmap, orientation: Int): Bitmap {
    val matrix = Matrix()
    when (orientation) {
      ExifInterface.ORIENTATION_ROTATE_90 -> matrix.postRotate(90f)
      ExifInterface.ORIENTATION_ROTATE_180 -> matrix.postRotate(180f)
      ExifInterface.ORIENTATION_ROTATE_270 -> matrix.postRotate(270f)
      ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> matrix.preScale(-1f, 1f)
      ExifInterface.ORIENTATION_FLIP_VERTICAL -> matrix.preScale(1f, -1f)
      ExifInterface.ORIENTATION_TRANSPOSE -> {
        matrix.postRotate(90f)
        matrix.postScale(-1f, 1f)
      }
      ExifInterface.ORIENTATION_TRANSVERSE -> {
        matrix.postRotate(270f)
        matrix.postScale(-1f, 1f)
      }
      else -> return bitmap
    }
    return Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true)
  }

  private fun resolvePlayableVideoUri(uriString: String, fallbackFile: File): Uri {
    val uri = Uri.parse(uriString)
    val scheme = uri.scheme?.lowercase()
    if (scheme == "file" || scheme == "content") {
      return uri
    }
    if (scheme == null) {
      return Uri.fromFile(File(uriString))
    }
    openUriInputStream(uri)?.use { input ->
      FileOutputStream(fallbackFile).use { output ->
        input.copyTo(output)
      }
    } ?: throw IllegalStateException("Unable to read video stream for $uriString")
    return Uri.fromFile(fallbackFile)
  }

  private fun probeVideoDurationMs(uri: Uri): Long {
    val retriever = MediaMetadataRetriever()
    return try {
      if (uri.scheme == "file" && uri.path != null) {
        retriever.setDataSource(uri.path)
      } else {
        retriever.setDataSource(reactContext, uri)
      }
      val raw = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)
      raw?.toLongOrNull() ?: 0L
    } catch (_: Exception) {
      0L
    } finally {
      try {
        retriever.release()
      } catch (_: Exception) {
      }
    }
  }

  private fun resolveMusicFile(musicMap: ReadableMap, targetBaseFile: File): File {
    val rawResName = musicMap.getString("rawResourceName")
    val customUri = musicMap.getString("customUri")

    if (!rawResName.isNullOrBlank()) {
      val resId = reactContext.resources.getIdentifier(
        rawResName,
        "raw",
        reactContext.packageName,
      )
      if (resId == 0) {
        throw IllegalStateException("Bundled audio resource '$rawResName' was not found.")
      }
      val outWav = File(targetBaseFile.parentFile, "${targetBaseFile.name}.wav")
      reactContext.resources.openRawResource(resId).use { input ->
        FileOutputStream(outWav).use { output ->
          input.copyTo(output)
        }
      }
      Log.i(
        DEBUG_TAG,
        "resolveMusicFile(sample): rawResName=$rawResName resId=$resId bytes=${outWav.length()}",
      )
      return outWav
    }

    if (!customUri.isNullOrBlank()) {
      val parsed = Uri.parse(customUri)
      Log.i(
        DEBUG_TAG,
        "resolveMusicFile(device): uri=${sanitizeUriForLog(parsed)} mime=${describeUriMime(parsed, null)}",
      )
      if (parsed.scheme == "file" && parsed.path != null) {
        val f = File(parsed.path!!)
        if (f.exists()) return f
      }
      val outAudio = File(targetBaseFile.parentFile, "${targetBaseFile.name}.audio")
      openUriInputStream(parsed)?.use { input ->
        FileOutputStream(outAudio).use { output ->
          input.copyTo(output)
        }
      } ?: throw IllegalStateException("Selected device audio file could not be read.")
      Log.i(
        DEBUG_TAG,
        "resolveMusicFile(device) copied to cache bytes=${outAudio.length()}",
      )
      return outAudio
    }

    throw IllegalStateException("No audio source specified for selected music track.")
  }

  private fun openUriInputStream(uri: Uri): InputStream? {
    val scheme = uri.scheme?.lowercase()
    return when {
      scheme == "content" -> reactContext.contentResolver.openInputStream(uri)
      scheme == "file" && uri.path != null -> FileInputStream(File(uri.path!!))
      scheme == null -> FileInputStream(File(uri.toString()))
      else -> reactContext.contentResolver.openInputStream(uri)
    }
  }

  private data class SavedGalleryResult(
    val contentUri: String,
    val displayPath: String,
  )

  private fun saveMp4ToGallery(sourceFile: File, displayFileName: String): SavedGalleryResult {
    if (!sourceFile.exists() || sourceFile.length() == 0L) {
      throw IllegalStateException("Rendered MP4 output file is missing or empty.")
    }

    val resolver = reactContext.contentResolver
    val albumName = "VB Music Video Maker"

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      val relativePath = "${Environment.DIRECTORY_MOVIES}/$albumName"
      val values = ContentValues().apply {
        put(MediaStore.Video.Media.DISPLAY_NAME, displayFileName)
        put(MediaStore.Video.Media.MIME_TYPE, "video/mp4")
        put(MediaStore.Video.Media.RELATIVE_PATH, relativePath)
        put(MediaStore.Video.Media.IS_PENDING, 1)
      }
      val collection = MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
      val itemUri = resolver.insert(collection, values)
        ?: throw IllegalStateException("MediaStore rejected new video entry.")
      try {
        resolver.openOutputStream(itemUri)?.use { out ->
          FileInputStream(sourceFile).use { input ->
            input.copyTo(out)
          }
        } ?: throw IllegalStateException("Could not open MediaStore output stream.")

        values.clear()
        values.put(MediaStore.Video.Media.IS_PENDING, 0)
        resolver.update(itemUri, values, null, null)

        return SavedGalleryResult(
          contentUri = itemUri.toString(),
          displayPath = "Movies/$albumName/$displayFileName",
        )
      } catch (e: Exception) {
        try {
          resolver.delete(itemUri, null, null)
        } catch (_: Exception) {
        }
        throw e
      }
    } else {
      val moviesDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_MOVIES)
      val targetDir = File(moviesDir, albumName)
      targetDir.mkdirs()
      val targetFile = File(targetDir, displayFileName)
      FileInputStream(sourceFile).use { input ->
        FileOutputStream(targetFile).use { output ->
          input.copyTo(output)
        }
      }
      MediaScannerConnection.scanFile(
        reactContext,
        arrayOf(targetFile.absolutePath),
        arrayOf("video/mp4"),
        null,
      )
      val providerUri = FileProvider.getUriForFile(
        reactContext,
        "${reactContext.packageName}.vbfileprovider",
        targetFile,
      )
      return SavedGalleryResult(
        contentUri = providerUri.toString(),
        displayPath = targetFile.absolutePath,
      )
    }
  }

  private fun hasSufficientStorage(dir: File, minBytes: Long): Boolean {
    return try {
      val stat = StatFs(dir.absolutePath)
      stat.availableBytes >= minBytes
    } catch (_: Exception) {
      true
    }
  }

  private fun sanitizeFileName(raw: String): String {
    return raw
      .replace(Regex("[^a-zA-Z0-9._-]+"), "_")
      .trim('_')
      .ifBlank { "VB_Music_Video" }
  }

  private fun emitProgress(progressPercent: Int, stage: String) {
    if (!reactContext.hasActiveReactInstance()) return
    val payload = Arguments.createMap().apply {
      putInt("progress", progressPercent.coerceIn(0, 100))
      putString("stage", stage)
    }
    mainHandler.post {
      if (reactContext.hasActiveReactInstance()) {
        reactContext
          .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
          .emit("VbVideoExportProgress", payload)
      }
    }
  }

  private fun stopProgressPolling() {
    progressRunnable?.let { mainHandler.removeCallbacks(it) }
    progressRunnable = null
  }

  private fun cleanupWorkDir() {
    val dir = activeWorkDir
    activeWorkDir = null
    activeTempOutputFile = null
    if (dir != null && dir.exists()) {
      dir.deleteRecursively()
    }
  }

  private fun disposeActiveOverlayBitmaps(delayed: Boolean) {
    val snapshot = synchronized(activeTextOverlays) {
      if (activeTextOverlays.isEmpty()) {
        return
      }
      ArrayList(activeTextOverlays).also { activeTextOverlays.clear() }
    }
    val recycleAction = Runnable {
      var disposedCount = 0
      for (overlay in snapshot) {
        try {
          overlay.disposeBitmap()
          disposedCount += 1
        } catch (_: Exception) {
        }
      }
      Log.i(DEBUG_TAG, "Disposed $disposedCount timed text overlay bitmap(s)")
    }
    if (delayed) {
      mainHandler.postDelayed(recycleAction, 400L)
    } else {
      recycleAction.run()
    }
  }

  private fun finishWithSuccess(
    result: com.facebook.react.bridge.WritableMap,
    sessionId: Long = currentSessionId,
  ) {
    if (sessionId != currentSessionId) {
      return
    }
    val promise = activePromise
    activePromise = null
    disposeActiveOverlayBitmaps(delayed = false)
    cleanupWorkDir()
    isExporting.set(false)
    promise?.resolve(result)
  }

  private fun finishWithError(
    code: String,
    message: String,
    sessionId: Long = currentSessionId,
  ) {
    if (sessionId != currentSessionId) {
      return
    }
    stopProgressPolling()
    val promise = activePromise
    activePromise = null
    disposeActiveOverlayBitmaps(delayed = false)
    cleanupWorkDir()
    isExporting.set(false)
    promise?.reject(code, message)
  }

  private fun cancelCleanupAndReject(sessionId: Long = currentSessionId) {
    if (sessionId != currentSessionId) {
      return
    }
    stopProgressPolling()
    val promise = activePromise
    activePromise = null
    disposeActiveOverlayBitmaps(delayed = true)
    cleanupWorkDir()
    isExporting.set(false)
    promise?.reject("EXPORT_CANCELLED", "Video export was cancelled.")
  }

  override fun onHostResume() {
    // Keep any ongoing render alive cleanly
  }

  override fun onHostPause() {
    // Do not cancel during Share sheet or short background switches
  }

  override fun onHostDestroy() {
    if (isExporting.get()) {
      isCancelled.set(true)
      stopProgressPolling()
      try {
        activeTransformer?.cancel()
      } catch (_: Exception) {
      }
      activeTransformer = null
      cancelCleanupAndReject()
    }
  }

  override fun invalidate() {
    super.invalidate()
    reactContext.removeLifecycleEventListener(this)
    onHostDestroy()
    prepExecutor.shutdownNow()
  }

  private fun summarizeEditedMediaItem(item: EditedMediaItem): String {
    val lc = item.mediaItem.localConfiguration
    val uriSummary = sanitizeUriForLog(lc?.uri)
    val mime = describeUriMime(lc?.uri, lc?.mimeType)
    return "uri=$uriSummary mime=$mime imageDurationMs=${lc?.imageDurationMs} " +
      "durationUs=${item.durationUs} fps=${item.frameRate} " +
      "removeAudio=${item.removeAudio} removeVideo=${item.removeVideo} " +
      "clip=${item.mediaItem.clippingConfiguration.startPositionMs}..${item.mediaItem.clippingConfiguration.endPositionMs}ms"
  }

  private fun sanitizeUriForLog(uri: Uri?): String {
    if (uri == null) return "null"
    val scheme = uri.scheme?.lowercase() ?: "path"
    return when (scheme) {
      "content" -> {
        val lastSeg = uri.lastPathSegment?.takeLast(12)?.replace(Regex("[^a-zA-Z0-9._-]"), "_") ?: "item"
        "content://${uri.authority ?: "unknown"}/.../$lastSeg"
      }
      "file", "path" -> {
        val path = uri.path ?: uri.toString()
        val file = File(path)
        val cacheRoot = reactContext.cacheDir.absolutePath
        if (path.startsWith(cacheRoot)) {
          val rel = path.removePrefix(cacheRoot).replace('\\', '/')
          "file://app-cache$rel(exists=${file.exists()},bytes=${if (file.exists()) file.length() else -1})"
        } else {
          val ext = file.extension.ifBlank { "bin" }
          "file://<redacted>.$ext(exists=${file.exists()},bytes=${if (file.exists()) file.length() else -1})"
        }
      }
      else -> "$scheme://<redacted>"
    }
  }

  private fun describeUriMime(uri: Uri?, explicitMime: String?): String {
    if (!explicitMime.isNullOrBlank()) return explicitMime
    if (uri == null) return "unknown"
    val resolverMime =
      if (uri.scheme?.lowercase() == "content") {
        try {
          reactContext.contentResolver.getType(uri)
        } catch (_: Exception) {
          null
        }
      } else {
        null
      }
    if (!resolverMime.isNullOrBlank()) return resolverMime
    val ext = MimeTypeMap.getFileExtensionFromUrl(uri.toString()).ifBlank {
      uri.path?.substringAfterLast('.', "") ?: ""
    }
    val guessed = if (ext.isNotBlank()) MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext.lowercase()) else null
    return guessed ?: "unknown(ext=$ext)"
  }

  private fun logThrowable(contextLabel: String, throwable: Throwable, assetSummary: String) {
    val causeChain = StringBuilder()
    var cursor: Throwable? = throwable.cause
    var depth = 0
    while (cursor != null && depth < 10) {
      causeChain.append("\n  cause[$depth]: ${cursor.javaClass.name}: ${cursor.message}")
      cursor = cursor.cause
      depth++
    }
    Log.e(
      DEBUG_TAG,
      "[$contextLabel] asset=[$assetSummary] exception=${throwable.javaClass.name}: ${throwable.message}" +
        causeChain.toString() +
        "\nstackTrace:\n${Log.getStackTraceString(throwable)}",
    )
  }

  private inner class DiagnosticAssetLoaderFactory(
    private val delegate: AssetLoader.Factory,
  ) : AssetLoader.Factory {

    override fun createAssetLoader(
      editedMediaItem: EditedMediaItem,
      looper: Looper,
      listener: AssetLoader.Listener,
      compositionSettings: AssetLoader.CompositionSettings,
    ): AssetLoader {
      val itemSummary = summarizeEditedMediaItem(editedMediaItem)
      lastLoadingAssetSummary = itemSummary
      Log.i(
        DEBUG_TAG,
        "AssetLoaderFactory.createAssetLoader: $itemSummary " +
          "hdrMode=${compositionSettings.hdrMode} retainUltraHdr=${compositionSettings.retainHdrFromUltraHdrImage}",
      )

      val loggingListener = object : AssetLoader.Listener {
        override fun onDurationUs(durationUs: Long) {
          Log.i(DEBUG_TAG, "AssetLoader.onDurationUs($durationUs) for [$itemSummary]")
          listener.onDurationUs(durationUs)
        }

        override fun onTrackCount(trackCount: Int) {
          Log.i(DEBUG_TAG, "AssetLoader.onTrackCount($trackCount) for [$itemSummary]")
          listener.onTrackCount(trackCount)
        }

        override fun onTrackAdded(inputFormat: Format, supportedOutputTypes: Int): Boolean {
          val accepted = listener.onTrackAdded(inputFormat, supportedOutputTypes)
          Log.i(
            DEBUG_TAG,
            "AssetLoader.onTrackAdded: accepted=$accepted supportedOutputTypes=$supportedOutputTypes " +
              "sampleMime=${inputFormat.sampleMimeType} containerMime=${inputFormat.containerMimeType} " +
              "video=${inputFormat.width}x${inputFormat.height}@${inputFormat.frameRate} " +
              "audio=${inputFormat.sampleRate}Hz/${inputFormat.channelCount}ch/pcm=${inputFormat.pcmEncoding} " +
              "for [$itemSummary]",
          )
          return accepted
        }

        override fun onOutputFormat(format: Format): SampleConsumer? {
          Log.i(
            DEBUG_TAG,
            "AssetLoader.onOutputFormat: sampleMime=${format.sampleMimeType} " +
              "video=${format.width}x${format.height}@${format.frameRate} " +
              "audio=${format.sampleRate}Hz/${format.channelCount}ch/pcm=${format.pcmEncoding} " +
              "for [$itemSummary]",
          )
          return try {
            listener.onOutputFormat(format)
          } catch (e: ExportException) {
            Log.e(
              DEBUG_TAG,
              "AssetLoader.onOutputFormat threw ExportException: errorCodeName=${e.errorCodeName} " +
                "errorCode=${e.errorCode} for [$itemSummary]",
            )
            logThrowable("AssetLoader.onOutputFormat", e, itemSummary)
            throw e
          }
        }

        override fun onError(exportException: ExportException) {
          Log.e(
            DEBUG_TAG,
            "AssetLoader.Listener.onError: errorCodeName=${exportException.errorCodeName} " +
              "errorCode=${exportException.errorCode} message=${exportException.message} " +
              "for [$itemSummary]",
          )
          logThrowable("AssetLoader.Listener.onError", exportException, itemSummary)
          listener.onError(exportException)
        }
      }

      val underlying = delegate.createAssetLoader(
        editedMediaItem,
        looper,
        loggingListener,
        compositionSettings,
      )
      Log.i(
        DEBUG_TAG,
        "AssetLoader created: ${underlying.javaClass.simpleName} for [$itemSummary]",
      )

      return object : AssetLoader {
        override fun start() {
          lastLoadingAssetSummary = itemSummary
          Log.i(DEBUG_TAG, "AssetLoader.start() [${underlying.javaClass.simpleName}] for [$itemSummary]")
          underlying.start()
        }

        override fun getProgress(progressHolder: ProgressHolder): Int {
          return underlying.getProgress(progressHolder)
        }

        override fun getDecoderNames(): com.google.common.collect.ImmutableMap<Int, String> {
          return underlying.getDecoderNames()
        }

        override fun release() {
          Log.i(DEBUG_TAG, "AssetLoader.release() [${underlying.javaClass.simpleName}] for [$itemSummary]")
          underlying.release()
        }
      }
    }
  }

  companion object {
    private const val DEBUG_TAG = "VB_EXPORT_DEBUG"
  }
}
