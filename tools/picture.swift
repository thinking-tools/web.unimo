// Draws a picture of tools/ with this Mac's WebKit, at twice the size, and writes it down to its size as a JPEG:
// the share image (og.html), the profile banner (banner.html, wide for X, Bluesky and Mastodon, and LinkedIn's) and
// the plans' pictures in Stripe (plan.html).
//
//   swiftc -O tools/picture.swift -o /tmp/picture
//   /tmp/picture tools/og.html assets/og.jpg 1200 630
//   /tmp/picture tools/banner.html banner.jpg 1500 500
//   /tmp/picture tools/banner.html banner-linkedin.jpg 1584 396
//   /tmp/picture tools/plan.html plan-core.jpg 1024 1024 core
//
// A fifth word is a class set on the page's <html> before the shot: one page, several pictures.
// Twice the size and then down, because letters drawn large and made smaller are cleaner than letters drawn
// small. JPEG, because every app that shows a link reads it; WebP and AVIF are not read by all of them.
import AppKit
import WebKit

let args = CommandLine.arguments
let size = (5...6).contains(args.count) ? (Int(args[3]) ?? 0, Int(args[4]) ?? 0) : (0, 0)
guard size.0 > 0, size.1 > 0 else {
  print("usage: picture <page.html> <picture.jpg> <width> <height> [class]")
  exit(1)
}
let (width, height) = size
let variant = args.count == 6 ? args[5] : ""
let page = URL(fileURLWithPath: args[1])
let picture = URL(fileURLWithPath: args[2])

final class Painter: NSObject, WKNavigationDelegate {
  let view = WKWebView(frame: NSRect(x: 0, y: 0, width: width, height: height))

  func start() {
    view.navigationDelegate = self
    // the page sits in tools/ and takes its pictures from assets/
    view.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent().deletingLastPathComponent())
  }

  func webView(_ view: WKWebView, didFinish _: WKNavigation!) {
    let ready = """
      if (variant) document.documentElement.classList.add(variant);
      await document.fonts.ready;
      await Promise.all([...document.images].map(i => i.decode()));
      """
    view.callAsyncJavaScript(ready, arguments: ["variant": variant], in: nil, in: .page) { result in
      if case .failure(let error) = result { fail("the page's pictures did not load: \(error)") }
      let shot = WKSnapshotConfiguration()
      shot.snapshotWidth = NSNumber(value: Double(2 * width) / (NSScreen.main?.backingScaleFactor ?? 1))
      view.takeSnapshot(with: shot) { image, error in
        guard let image else { fail("no snapshot: \(String(describing: error))") }
        write(image)
      }
    }
  }

  func webView(_: WKWebView, didFail _: WKNavigation!, withError error: Error) { fail("\(error)") }
  func webView(_: WKWebView, didFailProvisionalNavigation _: WKNavigation!, withError error: Error) { fail("\(error)") }
}

func write(_ image: NSImage) {
  let rep = NSBitmapImageRep(
    bitmapDataPlanes: nil, pixelsWide: width, pixelsHigh: height, bitsPerSample: 8, samplesPerPixel: 4,
    hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
  NSGraphicsContext.saveGraphicsState()
  NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
  NSGraphicsContext.current!.imageInterpolation = .high
  image.draw(in: NSRect(x: 0, y: 0, width: width, height: height))
  NSGraphicsContext.restoreGraphicsState()
  // in sRGB, and saying so in the file: apps read a picture without a profile as sRGB, and this Mac draws in its own
  guard let srgb = rep.converting(to: .sRGB, renderingIntent: .default),
        let jpeg = srgb.representation(using: .jpeg, properties: [.compressionFactor: 0.85]) else {
    fail("could not make a JPEG")
  }
  do {
    try jpeg.write(to: picture)
  } catch {
    fail("\(error)")
  }
  print("\(width) × \(height), \(jpeg.count / 1024) KB: \(picture.path)")
  exit(0)
}

func fail(_ why: String) -> Never {
  FileHandle.standardError.write("picture: \(why)\n".data(using: .utf8)!)
  exit(1)
}

let app = NSApplication.shared
app.setActivationPolicy(.prohibited)
let painter = Painter()
painter.start()
DispatchQueue.main.asyncAfter(deadline: .now() + 30) { fail("the page took more than 30 seconds") }
app.run()
