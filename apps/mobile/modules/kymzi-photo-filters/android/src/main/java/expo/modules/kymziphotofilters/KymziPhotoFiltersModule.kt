package expo.modules.kymziphotofilters

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.opengl.GLES20
import android.util.Base64
import android.widget.ImageView
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView
import jp.co.cyberagent.android.gpuimage.GPUImage
import jp.co.cyberagent.android.gpuimage.filter.GPUImageFilter
import java.io.ByteArrayOutputStream
import java.util.concurrent.ThreadPoolExecutor
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.TimeUnit
import kotlin.math.min

// The same 4x5 sRGB transform as Core Image, including the bias vector.
private class PhotoMatrixFilter(private val values: List<Double>) : GPUImageFilter(NO_FILTER_VERTEX_SHADER, """
  precision highp float;
  varying highp vec2 textureCoordinate;
  uniform sampler2D inputImageTexture;
  uniform mat4 colorMatrix;
  uniform vec4 colorBias;
  void main() { gl_FragColor = clamp(colorMatrix * texture2D(inputImageTexture, textureCoordinate) + colorBias, 0.0, 1.0); }
""".trimIndent()) {
  private var matrixLocation = 0
  private var biasLocation = 0
  override fun onInit() {
    super.onInit()
    matrixLocation = GLES20.glGetUniformLocation(program, "colorMatrix")
    biasLocation = GLES20.glGetUniformLocation(program, "colorBias")
  }
  override fun onInitialized() {
    super.onInitialized()
    // OpenGL uniforms are column-major; our recipes are row-major.
    setUniformMatrix4f(matrixLocation, FloatArray(16) { i -> values[(i % 4) * 5 + i / 4].toFloat() })
    setFloatVec4(biasLocation, floatArrayOf(values[4].toFloat(), values[9].toFloat(), values[14].toFloat(), values[19].toFloat()))
  }
}

private object PhotoRenderer {
  fun decode(source: String): Bitmap {
    require(source.startsWith("data:image/jpeg;base64,") && source.length <= 22_000_000) { "Choose another photo." }
    val data = Base64.decode(source.substringAfter(','), Base64.DEFAULT)
    val dimensions = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeByteArray(data, 0, data.size, dimensions)
    require(dimensions.outWidth > 0 && dimensions.outHeight > 0 && dimensions.outWidth.toLong() * dimensions.outHeight <= 25_000_000) { "Choose another photo." }
    return requireNotNull(BitmapFactory.decodeByteArray(data, 0, data.size)) { "Choose another photo." }
  }
  fun render(context: Context, input: Bitmap, matrix: List<Double>, size: Int, look: PhotoFilmOptions? = null): Bitmap {
    require(matrix.size == 20 && matrix.all { it.isFinite() && kotlin.math.abs(it) <= 10 }) { "Choose another filter." }
    val side = min(input.width, input.height)
    val crop = Bitmap.createBitmap(input, (input.width-side)/2, (input.height-side)/2, side, side)
    val scaled = Bitmap.createScaledBitmap(crop, size.coerceIn(32,1080), size.coerceIn(32,1080), true)
    if (crop !== input && crop !== scaled) crop.recycle()
    try {
      val gpu = GPUImage(context.applicationContext)
      val film = look?.let { PhotoFilmFilter(matrix, it, size) }
      gpu.setFilter(film ?: PhotoMatrixFilter(matrix))
      try { return requireNotNull(gpu.getBitmapWithFilterApplied(scaled)) { "Couldn’t prepare this photo." } }
      finally { film?.recycleBitmap() }
    } finally { if (scaled !== input) scaled.recycle() }
  }
  fun export(context: Context, source: String, matrix: List<Double>, maxLength: Int, look: PhotoFilmOptions? = null): String {
    val input = decode(source)
    try {
      val sizes = if ((look?.previewSize ?: 0) > 0) listOf(look!!.previewSize.coerceIn(32,900)) else listOf(900,720,540,420)
      for (size in sizes) {
        val image = render(context, input, matrix, size, look)
        try {
          for (quality in listOf(86,70,50,32)) {
            val bytes = ByteArrayOutputStream()
            image.compress(Bitmap.CompressFormat.JPEG, quality, bytes)
            val result = "data:image/jpeg;base64," + Base64.encodeToString(bytes.toByteArray(), Base64.NO_WRAP)
            if (result.length <= maxLength.coerceIn(10_000,180_000)) return result
          }
        } finally { image.recycle() }
      }
      error("This photo is too large. Choose another.")
    } finally { input.recycle() }
  }
}

class KymziPhotoFiltersModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("KymziPhotoFilters")
    Constants("engine" to "GPUImage")
    AsyncFunction("renderAsync") { source: String, matrix: List<Double>, maxLength: Int ->
      PhotoRenderer.export(requireNotNull(appContext.reactContext), source, matrix, maxLength)
    }
    AsyncFunction("renderLookAsync") { source: String, matrix: List<Double>, look: PhotoFilmOptions, maxLength: Int ->
      PhotoRenderer.export(requireNotNull(appContext.reactContext), source, matrix, maxLength, look)
    }
    View(PhotoFilterView::class) {
      Events("onReady", "onError")
      Prop("source") { view: PhotoFilterView, value: String -> view.source = value }
      Prop("matrix") { view: PhotoFilterView, value: List<Double> -> view.matrix = value }
      Prop("recipeKey") { view: PhotoFilterView, value: String -> view.recipeKey = value }
    }
  }
}

class PhotoFilterView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  override val shouldUseAndroidLayout = true
  private val imageView = ImageView(context).apply { scaleType = ImageView.ScaleType.CENTER_CROP }
  private val onReady by EventDispatcher()
  private val onError by EventDispatcher()
  private val worker = ThreadPoolExecutor(0,1,20,TimeUnit.SECONDS,LinkedBlockingQueue<Runnable>())
  @Volatile private var generation = 0
  private var decodedSource = ""
  private var decodedImage: Bitmap? = null
  private var displayed: Bitmap? = null
  var source = ""
    set(value) { if (field != value) { field = value; scheduleRender() } }
  var matrix: List<Double> = emptyList()
    set(value) { if (field != value) { field = value; scheduleRender() } }
  var recipeKey = ""
    set(value) { if (field != value) { field = value; scheduleRender() } }
  init { clipToOutline = true; addView(imageView, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT)) }
  override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, bottom: Int) { super.onLayout(changed,left,top,right,bottom); imageView.layout(0,0,right-left,bottom-top) }
  override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) { super.onSizeChanged(w,h,oldw,oldh); scheduleRender() }
  private fun scheduleRender() {
    val requested = ++generation
    post {
      if (requested != generation || source.isEmpty() || matrix.size != 20 || width <= 0 || worker.isShutdown) return@post
      val source = this.source; val matrix = this.matrix.toList(); val key = recipeKey; val size = width.coerceIn(32,900)
      worker.execute {
        if (requested != generation) return@execute
        try {
          if (decodedSource != source || decodedImage == null) { decodedImage?.recycle(); decodedImage = PhotoRenderer.decode(source); decodedSource = source }
          val result = PhotoRenderer.render(context, requireNotNull(decodedImage), matrix, size)
          post {
            if (requested == generation && isAttachedToWindow) { val old = displayed; displayed = result; imageView.setImageBitmap(result); old?.recycle(); onReady(mapOf("recipeKey" to key, "engine" to "GPUImage")) }
            else result.recycle()
          }
        } catch (error: Exception) { post { if (requested == generation) onError(mapOf("message" to (error.message ?: "Couldn’t prepare this photo."))) } }
      }
    }
  }
  override fun onDetachedFromWindow() {
    generation++
    super.onDetachedFromWindow()
    imageView.setImageDrawable(null); displayed?.recycle(); displayed = null
    // A detached native view can be reattached by navigation. Keep the worker reusable.
    worker.execute { decodedImage?.recycle(); decodedImage = null; decodedSource = "" }
  }
  override fun onAttachedToWindow() { super.onAttachedToWindow(); scheduleRender() }
}
