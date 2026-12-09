package expo.modules.kymziphotofilters

import android.graphics.Bitmap
import android.graphics.Color
import android.opengl.GLES20
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import jp.co.cyberagent.android.gpuimage.filter.GPUImageTwoInputFilter
import kotlin.math.roundToInt

class PhotoFilmOptions : Record {
  @Field var cube: List<Double> = emptyList()
  @Field var dimension: Int = 17
  @Field var grain: Double = 0.0
  @Field var previewSize: Int = 0
}

/** Two bilinear texture samples interpolate the blue slices of a 17³ color cube. */
internal class PhotoFilmFilter(private val values: List<Double>, private val look: PhotoFilmOptions, private val size: Int) : GPUImageTwoInputFilter("""
  precision highp float;
  varying highp vec2 textureCoordinate;
  varying highp vec2 textureCoordinate2;
  uniform sampler2D inputImageTexture;
  uniform sampler2D inputImageTexture2;
  uniform mat4 colorMatrix;
  uniform vec4 colorBias;
  uniform float grain;
  uniform float imageSize;
  void main() {
    vec4 pixel = texture2D(inputImageTexture, textureCoordinate);
    vec3 p = clamp(pixel.rgb, 0.0, 1.0) * 16.0;
    float slice = floor(p.b);
    vec2 uv0 = (vec2(slice * 17.0 + p.r, p.g) + 0.5) / vec2(289.0, 17.0);
    vec2 uv1 = (vec2(min(16.0, slice + 1.0) * 17.0 + p.r, p.g) + 0.5) / vec2(289.0, 17.0);
    vec3 graded = mix(texture2D(inputImageTexture2, uv0).rgb, texture2D(inputImageTexture2, uv1).rgb, fract(p.b));
    vec4 color = colorMatrix * vec4(graded, pixel.a) + colorBias;
    vec2 point = floor(textureCoordinate2 * imageSize);
    float noise = fract(sin(dot(point, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    gl_FragColor = vec4(clamp(color.rgb + vec3(noise * grain), 0.0, 1.0), clamp(color.a, 0.0, 1.0));
  }
""".trimIndent()) {
  private var matrixLocation = 0
  private var biasLocation = 0
  private var grainLocation = 0
  private var sizeLocation = 0
  init {
    require(look.dimension == 17 && look.cube.size == 17 * 17 * 17 * 4 && look.cube.all { it.isFinite() && it in 0.0..1.0 } && look.grain.isFinite() && look.grain in 0.0..0.1) { "Choose another filter." }
    val pixels = IntArray(289 * 17)
    for (b in 0 until 17) for (g in 0 until 17) for (r in 0 until 17) {
      val i = ((b * 17 + g) * 17 + r) * 4
      pixels[g * 289 + b * 17 + r] = Color.rgb((look.cube[i] * 255).roundToInt(), (look.cube[i+1] * 255).roundToInt(), (look.cube[i+2] * 255).roundToInt())
    }
    setBitmap(Bitmap.createBitmap(pixels, 289, 17, Bitmap.Config.ARGB_8888))
  }
  override fun onInit() {
    super.onInit()
    matrixLocation = GLES20.glGetUniformLocation(program, "colorMatrix")
    biasLocation = GLES20.glGetUniformLocation(program, "colorBias")
    grainLocation = GLES20.glGetUniformLocation(program, "grain")
    sizeLocation = GLES20.glGetUniformLocation(program, "imageSize")
  }
  override fun onInitialized() {
    super.onInitialized()
    setUniformMatrix4f(matrixLocation, FloatArray(16) { i -> values[(i % 4) * 5 + i / 4].toFloat() })
    setFloatVec4(biasLocation, floatArrayOf(values[4].toFloat(), values[9].toFloat(), values[14].toFloat(), values[19].toFloat()))
    setFloat(grainLocation, look.grain.toFloat())
    setFloat(sizeLocation, size.toFloat())
  }
}
