// personmatte: TikTok-style person cutout matte with Apple Vision (on-device, streams frame by frame).
// usage: personmatte <in.mp4> <out_mask.mov> [accurate|balanced] [maxSeconds]
// Writes a greyscale matte video (white = person) at the source size and frame rate.
import Foundation
import AVFoundation
import Vision
import CoreImage

let a = CommandLine.arguments
guard a.count >= 3 else { print("usage: personmatte in.mp4 out_mask.mov [accurate|balanced] [maxSeconds]"); exit(1) }
let inURL = URL(fileURLWithPath: a[1]), outURL = URL(fileURLWithPath: a[2])
let quality: VNGeneratePersonSegmentationRequest.QualityLevel = (a.count > 3 && a[3] == "balanced") ? .balanced : .accurate
let maxSec = a.count > 4 ? Double(a[4]) ?? 1e9 : 1e9
try? FileManager.default.removeItem(at: outURL)

let asset = AVURLAsset(url: inURL)
let track = asset.tracks(withMediaType: .video)[0]
// Frames are read unrotated; the rotation is carried over on the writer (wIn.transform below).
let W = Int(abs(track.naturalSize.width)), H = Int(abs(track.naturalSize.height))
let reader = try AVAssetReader(asset: asset)
let rOut = AVAssetReaderTrackOutput(track: track, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
rOut.alwaysCopiesSampleData = false
reader.add(rOut)
let writer = try AVAssetWriter(outputURL: outURL, fileType: .mov)
let wIn = AVAssetWriterInput(mediaType: .video, outputSettings: [AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: W, AVVideoHeightKey: H,
    AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 8_000_000]])
wIn.transform = track.preferredTransform
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: wIn, sourcePixelBufferAttributes: [
    kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: W, kCVPixelBufferHeightKey as String: H])
writer.add(wIn)
reader.startReading(); writer.startWriting(); writer.startSession(atSourceTime: .zero)
let ctx = CIContext()
let req = VNGeneratePersonSegmentationRequest()
req.qualityLevel = quality
req.outputPixelFormat = kCVPixelFormatType_OneComponent8
var n = 0
while let sb = rOut.copyNextSampleBuffer() {
    autoreleasepool {
        guard let pb = CMSampleBufferGetImageBuffer(sb) else { return }
        let t = CMSampleBufferGetPresentationTimeStamp(sb)
        if t.seconds > maxSec { return }
        let h = VNImageRequestHandler(cvPixelBuffer: pb, options: [:])
        try? h.perform([req])
        guard let m = req.results?.first?.pixelBuffer else { return }
        var mi = CIImage(cvPixelBuffer: m)
        let sx = CGFloat(CVPixelBufferGetWidth(pb)) / mi.extent.width, sy = CGFloat(CVPixelBufferGetHeight(pb)) / mi.extent.height
        mi = mi.transformed(by: CGAffineTransform(scaleX: sx, y: sy))
        while !wIn.isReadyForMoreMediaData { usleep(2000) }
        var outPB: CVPixelBuffer?
        CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &outPB)
        ctx.render(mi, to: outPB!)
        adaptor.append(outPB!, withPresentationTime: t)
        n += 1
        if n % 300 == 0 { print("frames \(n)") }
    }
    if CMSampleBufferGetPresentationTimeStamp(sb).seconds > maxSec { break }
}
wIn.markAsFinished()
let sem = DispatchSemaphore(value: 0)
writer.finishWriting { sem.signal() }
sem.wait()
print("done \(n) frames -> \(outURL.path)")
