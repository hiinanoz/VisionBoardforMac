// Vision Board — macOS masaüstü widget'ı
// Tamamen yerel çalışır; internete bağlanmaz.
// Arayüz Resources/web içindeki HTML/CSS/JS dosyalarıdır, bu dosya yalnızca
// pencereyi, menü çubuğu simgesini, boşta kalma algılamasını ve kaydetmeyi yönetir.

import Cocoa
import WebKit
import ServiceManagement
import UniformTypeIdentifiers

// MARK: - Yardımcı sınıflar

/// Kenarlıksız pencere normalde klavye odağı alamaz; panoda yazı yazabilmek için açıyoruz.
final class BoardWindow: NSWindow {
    override var canBecomeKey: Bool { true }
    override var canBecomeMain: Bool { true }
}

/// Uygulama arka plandayken ilk tıklamanın da çalışması için.
final class BoardWebView: WKWebView {
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
}

/// Fareyi, uygulama aktif olmasa bile takip eden kapsayıcı görünüm.
final class HoverView: NSView {
    var onHover: ((Bool) -> Void)?
    var onMove: ((NSPoint) -> Void)?
    private var area: NSTrackingArea?

    override func updateTrackingAreas() {
        super.updateTrackingAreas()
        if let area = area { removeTrackingArea(area) }
        let newArea = NSTrackingArea(
            rect: bounds,
            options: [.mouseEnteredAndExited, .mouseMoved, .activeAlways, .inVisibleRect],
            owner: self,
            userInfo: nil
        )
        addTrackingArea(newArea)
        area = newArea
    }

    override func mouseEntered(with event: NSEvent) { onHover?(true) }
    override func mouseExited(with event: NSEvent) { onHover?(false) }
    override func mouseMoved(with event: NSEvent) {
        onMove?(convert(event.locationInWindow, from: nil))
    }
}

enum Corner: String, CaseIterable {
    case topRight, bottomRight, topLeft, bottomLeft

    var title: String {
        switch self {
        case .topRight: return "Sağ Üst"
        case .bottomRight: return "Sağ Alt"
        case .topLeft: return "Sol Üst"
        case .bottomLeft: return "Sol Alt"
        }
    }
}

// MARK: - Uygulama

final class AppDelegate: NSObject, NSApplicationDelegate, NSWindowDelegate,
                         WKScriptMessageHandler, WKUIDelegate, WKNavigationDelegate {

    // Widget kartı 220x236; etrafındaki şeffaf boşluk ışıltıların uçuşması için.
    private let compactSize = NSSize(width: 360, height: 330)
    private let cardSize = NSSize(width: 220, height: 236)
    private let edgeMargin: CGFloat = 22

    private var window: BoardWindow!
    private var hoverView: HoverView!
    private var webView: BoardWebView!
    private var statusItem: NSStatusItem!
    private var idleTimer: Timer?
    private var expanded = false
    private var widgetHidden = false
    private var lastPointerSent = Date.distantPast

    private var corner: Corner {
        get { Corner(rawValue: UserDefaults.standard.string(forKey: "corner") ?? "") ?? .topRight }
        set { UserDefaults.standard.set(newValue.rawValue, forKey: "corner") }
    }

    private lazy var dataDir: URL = {
        let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        let dir = base.appendingPathComponent("VisionBoard", isDirectory: true)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir
    }()
    private var dataFile: URL { dataDir.appendingPathComponent("board.json") }
    private var backupFile: URL { dataDir.appendingPathComponent("board.backup.json") }

    // MARK: Başlangıç

    func applicationDidFinishLaunching(_ notification: Notification) {
        buildMainMenu()
        buildStatusItem()
        buildWindow()
        makeDailyBackup()

        idleTimer = Timer.scheduledTimer(withTimeInterval: 5, repeats: true) { [weak self] _ in
            self?.reportIdle()
        }
        idleTimer?.tolerance = 1.5

        NotificationCenter.default.addObserver(
            self, selector: #selector(screensChanged),
            name: NSApplication.didChangeScreenParametersNotification, object: nil
        )
    }

    private func buildWindow() {
        window = BoardWindow(
            contentRect: NSRect(origin: .zero, size: compactSize),
            styleMask: [.borderless],
            backing: .buffered,
            defer: false
        )
        window.isOpaque = false
        window.backgroundColor = .clear
        window.hasShadow = false
        window.isReleasedWhenClosed = false
        window.delegate = self

        let initialJSON = loadDataJSON()
        applyAppearance(Self.appearanceSetting(in: initialJSON))

        let config = WKWebViewConfiguration()
        let controller = WKUserContentController()
        controller.add(self, name: "vb")
        controller.addUserScript(WKUserScript(
            source: "window.__VB_INITIAL__ = \(initialJSON);",
            injectionTime: .atDocumentStart,
            forMainFrameOnly: true
        ))
        config.userContentController = controller

        hoverView = HoverView(frame: NSRect(origin: .zero, size: compactSize))
        hoverView.autoresizingMask = [.width, .height]

        webView = BoardWebView(frame: hoverView.bounds, configuration: config)
        webView.autoresizingMask = [.width, .height]
        webView.setValue(false, forKey: "drawsBackground")
        if #available(macOS 12.0, *) { webView.underPageBackgroundColor = .clear }
        webView.uiDelegate = self
        webView.navigationDelegate = self
        hoverView.addSubview(webView)

        hoverView.onHover = { [weak self] inside in
            guard let self = self, !self.expanded else { return }
            self.js("VBNative.hover(\(inside))")
        }
        hoverView.onMove = { [weak self] p in
            guard let self = self, !self.expanded else { return }
            // Saniyede en fazla ~30 güncelleme: işlemciyi yormasın.
            let now = Date()
            guard now.timeIntervalSince(self.lastPointerSent) > 0.033 else { return }
            self.lastPointerSent = now
            let y = self.hoverView.bounds.height - p.y
            self.js("VBNative.pointer(\(Int(p.x)),\(Int(y)))")
        }

        window.contentView = hoverView

        if let index = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "web") {
            webView.loadFileURL(index, allowingReadAccessTo: index.deletingLastPathComponent())
        }

        applyCompactMode()
    }

    // MARK: Menü

    private func buildMainMenu() {
        // Kopyala/Yapıştır/Geri Al kısayollarının metin kutularında çalışması için gerekli.
        let main = NSMenu()

        let appItem = NSMenuItem()
        let appMenu = NSMenu()
        appMenu.addItem(withTitle: "Panoyu Kapat", action: #selector(collapseBoard), keyEquivalent: "w")
        appMenu.addItem(withTitle: "Vision Board'dan Çık", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        appItem.submenu = appMenu
        main.addItem(appItem)

        let editItem = NSMenuItem()
        let edit = NSMenu(title: "Düzen")
        edit.addItem(withTitle: "Geri Al", action: Selector(("undo:")), keyEquivalent: "z")
        let redo = edit.addItem(withTitle: "Yinele", action: Selector(("redo:")), keyEquivalent: "z")
        redo.keyEquivalentModifierMask = [.command, .shift]
        edit.addItem(.separator())
        edit.addItem(withTitle: "Kes", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        edit.addItem(withTitle: "Kopyala", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        edit.addItem(withTitle: "Yapıştır", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        edit.addItem(withTitle: "Tümünü Seç", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        editItem.submenu = edit
        main.addItem(editItem)

        NSApp.mainMenu = main
    }

    private func buildStatusItem() {
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        statusItem.button?.title = "✨"
        statusItem.button?.toolTip = "Vision Board"
        rebuildStatusMenu()
    }

    private func rebuildStatusMenu() {
        let menu = NSMenu()
        menu.autoenablesItems = false // aksi hâlde toggle.isEnabled yok sayılır
        menu.addItem(withTitle: "Vision Board'u Aç", action: #selector(expandBoard), keyEquivalent: "")

        let toggle = menu.addItem(
            withTitle: widgetHidden ? "Widget'ı Göster" : "Widget'ı Gizle",
            action: #selector(toggleWidget), keyEquivalent: ""
        )
        toggle.isEnabled = !expanded

        let cornerItem = NSMenuItem(title: "Widget Konumu", action: nil, keyEquivalent: "")
        let cornerMenu = NSMenu()
        for c in Corner.allCases {
            let item = cornerMenu.addItem(withTitle: c.title, action: #selector(pickCorner(_:)), keyEquivalent: "")
            item.representedObject = c.rawValue
            item.state = (c == corner) ? .on : .off
        }
        cornerItem.submenu = cornerMenu
        menu.addItem(cornerItem)

        menu.addItem(.separator())
        if #available(macOS 13.0, *) {
            let login = menu.addItem(withTitle: "Girişte Otomatik Başlat", action: #selector(toggleLogin), keyEquivalent: "")
            login.state = SMAppService.mainApp.status == .enabled ? .on : .off
        }
        menu.addItem(withTitle: "Veri Klasörünü Göster", action: #selector(revealData), keyEquivalent: "")
        menu.addItem(.separator())
        menu.addItem(withTitle: "Çıkış", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")

        for item in menu.items where item.action != #selector(NSApplication.terminate(_:)) {
            item.target = item.target ?? self
        }
        for item in cornerMenu.items { item.target = self }
        statusItem.menu = menu
    }

    @objc private func pickCorner(_ sender: NSMenuItem) {
        guard let raw = sender.representedObject as? String, let c = Corner(rawValue: raw) else { return }
        corner = c
        if !expanded { positionCompact() }
        rebuildStatusMenu()
    }

    @objc private func toggleWidget() {
        widgetHidden.toggle()
        if widgetHidden { window.orderOut(nil) } else { window.orderFront(nil) }
        rebuildStatusMenu()
    }

    @objc private func toggleLogin() {
        if #available(macOS 13.0, *) {
            let service = SMAppService.mainApp
            do {
                if service.status == .enabled { try service.unregister() } else { try service.register() }
            } catch {
                let alert = NSAlert()
                alert.messageText = "Girişte başlatma ayarlanamadı"
                alert.informativeText = "Uygulamayı Uygulamalar (Applications) klasörüne taşıyıp tekrar deneyin.\n\n\(error.localizedDescription)"
                alert.runModal()
            }
        }
        rebuildStatusMenu()
    }

    @objc private func revealData() {
        // board.json ilk kayıttan önce yoktur; o zaman klasörün kendisini aç.
        if FileManager.default.fileExists(atPath: dataFile.path) {
            NSWorkspace.shared.activateFileViewerSelecting([dataFile])
        } else {
            NSWorkspace.shared.open(dataDir)
        }
    }

    // MARK: Modlar

    private var widgetLevel: NSWindow.Level {
        // Masaüstü simgelerinin hemen üstü: diğer pencerelerin altında kalır, masaüstünde görünür.
        NSWindow.Level(rawValue: Int(CGWindowLevelForKey(.desktopIconWindow)) + 1)
    }

    private func applyCompactMode() {
        expanded = false
        window.level = widgetLevel
        window.collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle]
        window.hasShadow = false
        positionCompact()
        js("VBNative.mode('widget')")
        if !widgetHidden { window.orderFront(nil) }
        rebuildStatusMenu()
    }

    private func positionCompact() {
        guard let screen = NSScreen.main ?? NSScreen.screens.first else { return }
        let vf = screen.visibleFrame
        // Kartın kendisi ekran kenarından edgeMargin kadar içeride dursun.
        let padX = (compactSize.width - cardSize.width) / 2
        let padY = (compactSize.height - cardSize.height) / 2
        var origin = NSPoint.zero
        switch corner {
        case .topRight:
            origin = NSPoint(x: vf.maxX - edgeMargin - cardSize.width - padX, y: vf.maxY - edgeMargin - cardSize.height - padY)
        case .bottomRight:
            origin = NSPoint(x: vf.maxX - edgeMargin - cardSize.width - padX, y: vf.minY + edgeMargin - padY)
        case .topLeft:
            origin = NSPoint(x: vf.minX + edgeMargin - padX, y: vf.maxY - edgeMargin - cardSize.height - padY)
        case .bottomLeft:
            origin = NSPoint(x: vf.minX + edgeMargin - padX, y: vf.minY + edgeMargin - padY)
        }
        window.setFrame(NSRect(origin: origin, size: compactSize), display: true)
    }

    /// Ayarlar → Görünüm: "system" / "light" / "dark". WebKit, prefers-color-scheme'i pencereden alır.
    private func applyAppearance(_ value: String?) {
        switch value {
        case "light": window.appearance = NSAppearance(named: .aqua)
        case "dark": window.appearance = NSAppearance(named: .darkAqua)
        default: window.appearance = nil
        }
    }

    private static func appearanceSetting(in json: String) -> String? {
        guard let data = json.data(using: .utf8),
              let object = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let settings = object["settings"] as? [String: Any] else { return nil }
        return settings["appearance"] as? String
    }

    @objc func expandBoard() {
        guard let screen = NSScreen.main ?? NSScreen.screens.first else { return }
        expanded = true
        let vf = screen.visibleFrame
        let w = min(1240, vf.width - 60)
        let h = min(820, vf.height - 40)
        let frame = NSRect(x: vf.midX - w / 2, y: vf.midY - h / 2, width: w, height: h)

        js("VBNative.mode('board')")
        window.level = .normal
        window.collectionBehavior = [.moveToActiveSpace]
        window.hasShadow = true
        window.setFrame(frame, display: true)
        window.invalidateShadow()
        NSApp.activate(ignoringOtherApps: true)
        window.makeKeyAndOrderFront(nil)
        rebuildStatusMenu()
    }

    @objc func collapseBoard() {
        guard expanded else { return }
        window.orderOut(nil)
        applyCompactMode()
    }

    @objc private func screensChanged() {
        if !expanded { positionCompact() }
    }

    // MARK: Boşta kalma

    private func reportIdle() {
        // Erişilebilirlik izni gerektirmez; yalnızca son girişten bu yana geçen süreyi okur.
        let anyEvent = CGEventType(rawValue: ~0)!
        let seconds = CGEventSource.secondsSinceLastEventType(.combinedSessionState, eventType: anyEvent)
        js("VBNative.idleSeconds(\(Int(seconds)))")
    }

    func windowDidChangeOcclusionState(_ notification: Notification) {
        // Widget başka pencerelerin altında kaldıysa animasyonları tamamen durdur.
        let visible = window.occlusionState.contains(.visible)
        js("VBNative.visible(\(visible))")
    }

    // MARK: Veri

    private func loadDataJSON() -> String {
        if let data = try? Data(contentsOf: dataFile),
           (try? JSONSerialization.jsonObject(with: data)) != nil,
           let text = String(data: data, encoding: .utf8) {
            return text
        }
        if let data = try? Data(contentsOf: backupFile),
           (try? JSONSerialization.jsonObject(with: data)) != nil,
           let text = String(data: data, encoding: .utf8) {
            return text
        }
        return "null"
    }

    /// Günde bir kez önceki kaydın kopyasını alır (veri kaybına karşı).
    private func makeDailyBackup() {
        let fm = FileManager.default
        guard fm.fileExists(atPath: dataFile.path) else { return }
        let attrs = try? fm.attributesOfItem(atPath: backupFile.path)
        let last = attrs?[.modificationDate] as? Date ?? .distantPast
        if Date().timeIntervalSince(last) > 60 * 60 * 20 {
            try? fm.removeItem(at: backupFile)
            try? fm.copyItem(at: dataFile, to: backupFile)
        }
    }

    private func save(_ text: String) {
        guard let data = text.data(using: .utf8),
              (try? JSONSerialization.jsonObject(with: data)) != nil else { return }
        try? data.write(to: dataFile, options: .atomic)
    }

    // MARK: JS köprüsü

    private func js(_ code: String) {
        webView?.evaluateJavaScript("window.VBNative && \(code)", completionHandler: nil)
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let type = body["type"] as? String else { return }
        switch type {
        case "save":
            if let text = body["data"] as? String { save(text) }
        case "expand":
            expandBoard()
        case "collapse":
            collapseBoard()
        case "appearance":
            applyAppearance(body["value"] as? String)
        case "moveBy":
            guard expanded else { return }
            let dx = (body["dx"] as? NSNumber)?.doubleValue ?? 0
            let dy = (body["dy"] as? NSNumber)?.doubleValue ?? 0
            var origin = window.frame.origin
            origin.x += CGFloat(dx)
            origin.y -= CGFloat(dy)
            window.setFrameOrigin(origin)
        default:
            break
        }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        js("VBNative.mode('\(expanded ? "board" : "widget")')")
        reportIdle()
    }

    /// <input type="file"> için fotoğraf seçme penceresi.
    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let panel = NSOpenPanel()
        panel.canChooseFiles = true
        panel.canChooseDirectories = false
        panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        panel.allowedContentTypes = [.image]
        panel.beginSheetModal(for: window) { response in
            completionHandler(response == .OK ? panel.urls : nil)
        }
    }

    /// Dış bağlantıların uygulama içinde açılmasını engelle (uygulama tamamen yerel).
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        // Yalnızca paketteki arayüze izin ver. Aksi hâlde bir aya değil de boş bir yere
        // bırakılan fotoğraf, WebKit tarafından arayüzün yerine açılırdı.
        let webDir = Bundle.main.resourceURL?.appendingPathComponent("web", isDirectory: true).standardizedFileURL.path ?? "/"
        if let url = navigationAction.request.url,
           url.scheme == "about" || (url.isFileURL && url.standardizedFileURL.path.hasPrefix(webDir + "/")) {
            decisionHandler(.allow)
        } else {
            decisionHandler(.cancel)
        }
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { false }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.accessory)
app.run()
