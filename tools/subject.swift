// subject: on-device subject detection with Apple Vision (no installs).
// usage: subject [--labels] img1.jpg img2.jpg ...   -> JSON array, one entry per image.
// All boxes are [x, y, w, h] as fractions of the image, origin TOP-left.
import Foundation
import Vision
import AppKit

func box(_ r: CGRect) -> [Double] {
    // Vision uses bottom-left origin; flip to top-left.
    return [Double(r.minX), Double(1 - r.maxY), Double(r.width), Double(r.height)].map { ($0 * 10000).rounded() / 10000 }
}

var args = Array(CommandLine.arguments.dropFirst())
let wantLabels = args.contains("--labels")
let wantText = args.contains("--text")
args.removeAll { $0 == "--labels" || $0 == "--text" }
var out: [[String: Any]] = []
for path in args {
    var entry: [String: Any] = ["file": path]
    guard let img = NSImage(contentsOfFile: path),
          let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) else {
        entry["error"] = "unreadable"; out.append(entry); continue
    }
    entry["size"] = [cg.width, cg.height]
    let handler = VNImageRequestHandler(cgImage: cg, options: [:])
    let faces = VNDetectFaceRectanglesRequest()
    let humans = VNDetectHumanRectanglesRequest()
    humans.upperBodyOnly = false
    let attention = VNGenerateAttentionBasedSaliencyImageRequest()
    let objectness = VNGenerateObjectnessBasedSaliencyImageRequest()
    var reqs: [VNRequest] = [faces, humans, attention, objectness]
    let classify = VNClassifyImageRequest()
    if wantLabels { reqs.append(classify) }
    let ocr = VNRecognizeTextRequest()
    ocr.recognitionLevel = .accurate
    ocr.usesLanguageCorrection = false
    if wantText { reqs.append(ocr) }
    do { try handler.perform(reqs) } catch { entry["error"] = "\(error)"; out.append(entry); continue }
    entry["faces"] = (faces.results ?? []).map { ["box": box($0.boundingBox), "conf": Double($0.confidence)] }
    entry["humans"] = (humans.results ?? []).map { ["box": box($0.boundingBox), "conf": Double($0.confidence)] }
    if let s = attention.results?.first as? VNSaliencyImageObservation {
        entry["attention"] = (s.salientObjects ?? []).map { ["box": box($0.boundingBox), "conf": Double($0.confidence)] }
    }
    if let s = objectness.results?.first as? VNSaliencyImageObservation {
        entry["objects"] = (s.salientObjects ?? []).map { ["box": box($0.boundingBox), "conf": Double($0.confidence)] }
    }
    if wantText {
        entry["text"] = (ocr.results ?? []).compactMap { o -> [String: Any]? in
            guard let c = o.topCandidates(1).first else { return nil }
            return ["s": c.string, "conf": Double(c.confidence), "box": box(o.boundingBox)]
        }
    }
    if wantLabels {
        entry["labels"] = (classify.results ?? []).filter { $0.confidence > 0.25 }.prefix(8).map { ["id": $0.identifier, "conf": (Double($0.confidence) * 100).rounded() / 100] }
    }
    out.append(entry)
}
let data = try! JSONSerialization.data(withJSONObject: out, options: [])
print(String(data: data, encoding: .utf8)!)
