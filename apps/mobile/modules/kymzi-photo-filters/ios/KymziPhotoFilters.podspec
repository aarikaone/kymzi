Pod::Spec.new do |s|
  s.name = 'KymziPhotoFilters'
  s.version = '1.0.0'
  s.summary = 'Kymzi native Core Image photo filters'
  s.description = s.summary
  s.license = 'MIT'
  s.author = 'Kymzi'
  s.homepage = 'https://kymzi-f1e9d.web.app'
  s.platform = :ios, '15.1'
  s.source = { :path => '.' }
  s.static_framework = true
  s.swift_version = '5.9'
  s.dependency 'ExpoModulesCore'
  s.frameworks = 'CoreImage', 'Metal', 'UIKit'
  s.source_files = '**/*.swift'
end
