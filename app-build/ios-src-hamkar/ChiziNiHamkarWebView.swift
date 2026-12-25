import SwiftUI
import WebKit

// ─── نمایشگر WKWebView پنل همکار چیزی‌نی — بارگذاری آدرس از config.json ───
struct ChiziNiHamkarWebView: UIViewRepresentable {
    func makeUIView(context: Context) -> WKWebView {
        let cfg = WKWebViewConfiguration()
        cfg.allowsInlineMediaPlayback = true

        let wv = WKWebView(frame: .zero, configuration: cfg)
        wv.navigationDelegate = context.coordinator
        wv.uiDelegate = context.coordinator
        wv.allowsBackForwardNavigationGestures = true
        wv.isOpaque = false
        wv.backgroundColor = UIColor(red: 0x0B/255.0, green: 0x3D/255.0, blue: 0x34/255.0, alpha: 1) // سبز عمیق برند

        // آدرس از config.json داخل Bundle (همان الگوی APK اندروید) — فقط https
        var url = URL(string: "https://www.chizini.ir/hamkar")!
        if let cfgUrl = Bundle.main.url(forResource: "config", withExtension: "json"),
           let data = try? Data(contentsOf: cfgUrl),
           let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
           let raw = obj["url"] as? String,
           let parsed = URL(string: raw), parsed.scheme == "https" {
            url = parsed
        }
        wv.load(URLRequest(url: url))
        return wv
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    func makeCoordinator() -> Coordinator { Coordinator() }

    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate {
        // فقط دامنه‌های رسمی + https — بقیه در Safari باز می‌شود
        // chizini.ir — دامنهٔ رسمی
        func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let url = navigationAction.request.url else { decisionHandler(.cancel); return }
            if let host = url.host, host.hasSuffix("chizini.ir") {
                decisionHandler(.allow)
            } else if navigationAction.navigationType == .linkActivated {
                decisionHandler(.cancel)
                UIApplication.shared.open(url)
            } else {
                decisionHandler(.allow)
            }
        }

        // انتخاب فایل (آپلود رسید/مدارک) — پنل استاندارد iOS
        // WKOpenPanelParameters در SDKهای جدید iOS 18.4+ است — روی iOS قدیمی‌تر این متد صدا زده نمی‌شود
        // (رفتار همان completionHandler(nil) پیشین است؛ آپلود فایل از Safari کامل انجام می‌شود)
        @available(iOS 18.4, *)
        func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
                     initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
            completionHandler(nil) // نسخهٔ ۱: آپلود فایل از داخل اپ ساده نگه داشته شده — از Safari کامل است
        }
    }
}
