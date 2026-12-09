import ExpoModulesCore
import CoreImage
import Metal
import UIKit

enum PhotoRenderError: LocalizedError {
  case invalidPhoto, invalidLook, renderingFailed, photoTooLarge
  var errorDescription: String? {
    switch self {
    case .invalidPhoto: return "Choose another photo."
    case .invalidLook: return "Choose another filter."
    case .renderingFailed: return "Couldn’t prepare this photo. Try again."
    case .photoTooLarge: return "This photo is too large. Choose another."
    }
  }
}

struct PhotoFilmOptions: Record {
  @Field var cube: [Double] = []
  @Field var dimension: Int = 17
  @Field var grain: Double = 0
  @Field var previewSize: Int = 0
}

enum PhotoRenderer {
  static let grainKernel = CIColorKernel(source: "kernel vec4 kymziGrain(__sample pixel, float amount) { vec2 p = floor(destCoord()); float n = fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453) - 0.5; return vec4(clamp(pixel.rgb + vec3(n * amount), 0.0, 1.0), pixel.a); }")
  static let colorSpace = CGColorSpace(name: CGColorSpace.sRGB)!
  static let context: CIContext = {
    let options: [CIContextOption: Any] = [.workingColorSpace: colorSpace, .outputColorSpace: colorSpace, .cacheIntermediates: false]
    if let device = MTLCreateSystemDefaultDevice() { return CIContext(mtlDevice: device, options: options) }
    return CIContext(options: options)
  }()
  static func decode(_ source: String) throws -> CIImage {
    let prefix = "data:image/jpeg;base64,"
    guard source.hasPrefix(prefix), source.count <= 22_000_000,
      let data = Data(base64Encoded: String(source.dropFirst(prefix.count))),
      let image = CIImage(data: data, options: [.applyOrientationProperty: true]),
      image.extent.width > 0, image.extent.height > 0,
      image.extent.width * image.extent.height <= 25_000_000 else { throw PhotoRenderError.invalidPhoto }
    return image
  }
  static func render(_ source: CIImage, matrix: [Double], size: Int, look: PhotoFilmOptions? = nil) throws -> CGImage {
    guard matrix.count == 20, matrix.allSatisfy({ $0.isFinite && abs($0) <= 10 }),
      let filter = CIFilter(name: "CIColorMatrix") else { throw PhotoRenderError.invalidLook }
    let side = min(source.extent.width, source.extent.height)
    let rect = CGRect(x: source.extent.midX-side/2, y: source.extent.midY-side/2, width: side, height: side)
    let scale = CGFloat(max(32, min(1080, size))) / side
    var image = source.cropped(to: rect).transformed(by: CGAffineTransform(translationX: -rect.minX, y: -rect.minY)).transformed(by: CGAffineTransform(scaleX: scale, y: scale))
    if let look {
      guard look.dimension == 17, look.cube.count == 17 * 17 * 17 * 4,
        look.cube.allSatisfy({ $0.isFinite && $0 >= 0 && $0 <= 1 }),
        look.grain.isFinite, look.grain >= 0, look.grain <= 0.1 else { throw PhotoRenderError.invalidLook }
      let floats = look.cube.map(Float.init)
      let data = floats.withUnsafeBytes { Data($0) }
      guard let cube = CIFilter(name: "CIColorCubeWithColorSpace", parameters: [kCIInputImageKey: image, "inputCubeDimension": look.dimension, "inputCubeData": data, "inputColorSpace": colorSpace]),
        let graded = cube.outputImage else { throw PhotoRenderError.renderingFailed }
      image = graded
    }
    filter.setValue(image, forKey: kCIInputImageKey)
    for (row, key) in ["inputRVector", "inputGVector", "inputBVector", "inputAVector"].enumerated() {
      let n = row * 5
      filter.setValue(CIVector(x: matrix[n], y: matrix[n+1], z: matrix[n+2], w: matrix[n+3]), forKey: key)
    }
    filter.setValue(CIVector(x: matrix[4], y: matrix[9], z: matrix[14], w: matrix[19]), forKey: "inputBiasVector")
    guard var output = filter.outputImage else { throw PhotoRenderError.renderingFailed }
    if let look, look.grain > 0 {
      guard let grainKernel, let textured = grainKernel.apply(extent: image.extent, arguments: [output, look.grain]) else { throw PhotoRenderError.renderingFailed }
      output = textured
    }
    guard let result = context.createCGImage(output, from: image.extent, format: .RGBA8, colorSpace: colorSpace) else { throw PhotoRenderError.renderingFailed }
    return result
  }
  static func export(_ source: String, matrix: [Double], maxLength: Int, look: PhotoFilmOptions? = nil) throws -> String {
    let input = try decode(source), limit = max(10_000, min(180_000, maxLength))
    let sizes = (look?.previewSize ?? 0) > 0 ? [max(32, min(900, look!.previewSize))] : [900, 720, 540, 420]
    for size in sizes {
      let image = UIImage(cgImage: try render(input, matrix: matrix, size: size, look: look))
      for quality in [0.86, 0.70, 0.50, 0.32] {
        if let data = image.jpegData(compressionQuality: quality) {
          let result = "data:image/jpeg;base64," + data.base64EncodedString()
          if result.count <= limit { return result }
        }
      }
    }
    throw PhotoRenderError.photoTooLarge
  }
}

public final class KymziPhotoFiltersModule: Module {
  public func definition() -> ModuleDefinition {
    Name("KymziPhotoFilters")
    Constants(["engine": "Core Image"])
    AsyncFunction("renderAsync") { (source: String, matrix: [Double], maxLength: Int) -> String in
      try PhotoRenderer.export(source, matrix: matrix, maxLength: maxLength)
    }
    AsyncFunction("renderLookAsync") { (source: String, matrix: [Double], look: PhotoFilmOptions, maxLength: Int) -> String in
      try PhotoRenderer.export(source, matrix: matrix, maxLength: maxLength, look: look)
    }
    View(PhotoFilterView.self) {
      Events("onReady", "onError")
      Prop("source") { (view: PhotoFilterView, source: String) in view.source = source }
      Prop("matrix") { (view: PhotoFilterView, matrix: [Double]) in view.matrix = matrix }
      Prop("recipeKey") { (view: PhotoFilterView, key: String) in view.recipeKey = key }
    }
  }
}

final class PhotoFilterView: ExpoView {
  let onReady = EventDispatcher()
  let onError = EventDispatcher()
  var source = "" { didSet { if source != oldValue { scheduleRender() } } }
  var matrix: [Double] = [] { didSet { if matrix != oldValue { scheduleRender() } } }
  var recipeKey = "" { didSet { if recipeKey != oldValue { scheduleRender() } } }
  private let imageView = UIImageView()
  private let queue = DispatchQueue(label: "app.kymzi.photo-preview", qos: .userInteractive)
  private var generation = 0
  private var lastSize = 0
  // Accessed only on the serial rendering queue; a look change reuses the decoded original.
  private var decodedSource = ""
  private var decodedImage: CIImage?
  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    clipsToBounds = true
    imageView.contentMode = .scaleAspectFill
    imageView.clipsToBounds = true
    addSubview(imageView)
  }
  override func layoutSubviews() {
    super.layoutSubviews()
    imageView.frame = bounds
    let size = max(32, min(900, Int(bounds.width * UIScreen.main.scale)))
    if size != lastSize { lastSize = size; scheduleRender() }
  }
  private func scheduleRender() {
    generation += 1
    let requested = generation
    // Coalesce source, matrix and layout changes from the same React commit.
    DispatchQueue.main.async { [weak self] in
      guard let self, requested == self.generation, !self.source.isEmpty, self.matrix.count == 20, self.bounds.width > 0 else { return }
      let source = self.source, matrix = self.matrix, key = self.recipeKey, size = self.lastSize
      self.queue.async { [weak self] in
        guard let self else { return }
        do {
          if self.decodedSource != source || self.decodedImage == nil {
            self.decodedImage = try PhotoRenderer.decode(source)
            self.decodedSource = source
          }
          guard let input = self.decodedImage else { throw PhotoRenderError.invalidPhoto }
          let result = UIImage(cgImage: try PhotoRenderer.render(input, matrix: matrix, size: size))
          DispatchQueue.main.async { [weak self] in
            guard let self, requested == self.generation else { return }
            self.imageView.image = result
            self.onReady(["recipeKey": key, "engine": "Core Image"])
          }
        } catch {
          DispatchQueue.main.async { [weak self] in
            guard let self, requested == self.generation else { return }
            self.onError(["message": error.localizedDescription])
          }
        }
      }
    }
  }
}
