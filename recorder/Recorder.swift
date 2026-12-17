import Cocoa
import AVFoundation

func folder() throws -> URL {
    let dir = FileManager.default.temporaryDirectory.appendingPathComponent("PhonetikClips", isDirectory: true)
    try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
    return dir
}
func clipURL() throws -> URL {
    try folder().appendingPathComponent("Phonetik-\(UUID().uuidString.prefix(8)).wav")
}
let format: [String:Any] = [AVFormatIDKey:kAudioFormatLinearPCM, AVSampleRateKey:24000.0, AVNumberOfChannelsKey:1, AVLinearPCMBitDepthKey:16, AVLinearPCMIsFloatKey:false, AVLinearPCMIsBigEndianKey:false]
func copyClip(_ url: URL, to board: NSPasteboard) -> Bool {
    board.clearContents()
    return board.writeObjects([url as NSURL])
}
final class DragButton: NSButton, NSDraggingSource {
    var url: URL?
    override func mouseDown(with event: NSEvent) {
        guard let url, isEnabled else {return}
        let item = NSDraggingItem(pasteboardWriter: url as NSURL)
        item.setDraggingFrame(NSRect(x:0,y:0,width:42,height:42), contents:NSWorkspace.shared.icon(forFile:url.path))
        beginDraggingSession(with:[item],event:event,source:self)
    }
    func draggingSession(_ session:NSDraggingSession,sourceOperationMaskFor context:NSDraggingContext)->NSDragOperation { .copy }
}
final class Controller: NSObject, NSApplicationDelegate, AVAudioRecorderDelegate {
    let window = NSWindow(contentRect:NSRect(x:0,y:0,width:340,height:210),styleMask:[.titled,.closable,.miniaturizable],backing:.buffered,defer:false)
    let status = NSTextField(labelWithString:"Ready to record")
    let hint = NSTextField(labelWithString:"Stop to copy a WAV file to the clipboard.")
    let record = NSButton()
    let drag = DragButton()
    let copy = NSButton()
    let play = NSButton()
    let reveal = NSButton()
    let meter = NSLevelIndicator()
    var recorder:AVAudioRecorder?
    var player:AVAudioPlayer?
    var timer:Timer?
    func applicationDidFinishLaunching(_ note: Notification) {
        window.title = "Phonetik Recorder"
        window.level = .floating
        window.collectionBehavior = [.canJoinAllSpaces,.fullScreenAuxiliary]
        window.center()
        window.setFrameAutosaveName("PhonetikRecorder")
        let menu = NSMenu()
        let sub = NSMenu()
        let root = NSMenuItem(); menu.addItem(root); root.submenu = sub
        sub.addItem(withTitle:"Quit Phonetik Recorder",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        NSApp.mainMenu = menu
        func put(_ view:NSView,_ x:Int,_ y:Int,_ w:Int,_ h:Int){
            view.frame = NSRect(x:x,y:y,width:w,height:h)
            window.contentView!.addSubview(view)
        }
        status.font = .monospacedDigitSystemFont(ofSize:17,weight:.medium)
        status.alignment = .center
        put(status,10,168,320,25)
        meter.levelIndicatorStyle = .continuousCapacity
        meter.maxValue = 1
        put(meter,23,152,294,8)
        func button(_ b:NSButton,_ name:String,_ action:Selector?,_ x:Int,_ y:Int,_ w:Int,_ h:Int) {
            b.title = name
            b.bezelStyle = .regularSquare
            b.target = self
            b.action = action
            b.isEnabled = false
            put(b,x,y,w,h)
        }
        button(record,"●  Record",#selector(toggle),20,98,300,43)
        record.font = .systemFont(ofSize:17,weight:.semibold)
        record.contentTintColor = .systemRed
        record.isEnabled = true
        record.keyEquivalent = "\r"
        button(play,"Play",#selector(preview),20,56,58,32)
        button(copy,"Copy",#selector(recopy),82,56,58,32)
        button(drag,"Drag WAV",nil,144,56,94,32)
        button(reveal,"Finder",#selector(showFile),242,56,78,32)
        hint.alignment = .center
        hint.font = .systemFont(ofSize:12)
        hint.textColor = .secondaryLabelColor
        hint.maximumNumberOfLines = 2
        hint.lineBreakMode = .byWordWrapping
        put(hint,8,5,324,41)
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps:true)
    }
    func controls(_ enabled:Bool) {
        for b in [play,copy,drag,reveal] { b.isEnabled = enabled }
    }
    @objc func toggle(){
        if let r = recorder {
            record.isEnabled = false
            timer?.invalidate()
            r.stop()
            return
        }
        player?.stop()
        record.isEnabled = false
        AVCaptureDevice.requestAccess(for:.audio){ allowed in
            DispatchQueue.main.async {
                self.record.isEnabled = true
                if allowed {self.start()} else {
                    self.status.stringValue = "Microphone access needed"
                    self.hint.stringValue = "Allow Phonetik Recorder in System Settings → Privacy & Security → Microphone."
                }
            }
        }
    }
    func start(){
        do {
            let r = try AVAudioRecorder(url:clipURL(),settings:format)
            r.delegate = self
            r.isMeteringEnabled = true
            guard r.record() else {throw CocoaError(.fileWriteUnknown)}
            recorder = r
            controls(false)
            record.title = "■  Stop & Copy"
            hint.stringValue = "Recording locally. Stop to replace the clipboard."
            timer = Timer.scheduledTimer(withTimeInterval:0.08,repeats:true){ [weak self] _ in
                guard let self, let r = self.recorder else {return}
                let t = Int(r.currentTime)
                self.status.stringValue = String(format:"Recording  %02d:%02d",t/60,t%60)
                r.updateMeters()
                self.meter.doubleValue = max(0,1+Double(r.averagePower(forChannel:0))/55)
            }
        } catch {status.stringValue = "Couldn’t start recording"; hint.stringValue = error.localizedDescription}
    }
    func audioRecorderDidFinishRecording(_ r:AVAudioRecorder,successfully ok:Bool){
        timer?.invalidate()
        recorder = nil
        meter.doubleValue = 0
        record.title = "●  Record"
        record.isEnabled = true
        guard ok, let audio = try? AVAudioPlayer(contentsOf:r.url), audio.duration > 0 else {
            status.stringValue = "Recording failed"
            hint.stringValue = "Check the microphone and try again."
            controls(drag.url != nil)
            return
        }
        player = audio
        drag.url = r.url
        controls(true)
        recopy()
    }
    @objc func recopy(){
        guard let url = drag.url else {return}
        let ok = copyClip(url,to:.general)
        status.stringValue = ok ? String(format:"Copied  ·  %.1f seconds",player?.duration ?? 0) : "Drag the WAV into chat"
        hint.stringValue = "Paste with ⌘V or drag WAV into chat.\nTemporary file on this Mac."
    }
    @objc func showFile(){ if let url = drag.url { NSWorkspace.shared.activateFileViewerSelecting([url]) } }
    @objc func preview(){
        guard let player else {return}
        if player.isPlaying {player.stop()} else {player.currentTime = 0; player.play()}
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool {true}
    func applicationWillTerminate(_ notification: Notification){recorder?.stop()}
}
if CommandLine.arguments.contains("--self-test"){
    let u = try clipURL()
    defer {try? FileManager.default.removeItem(at:u)}
    do {
        let file = try AVAudioFile(forWriting:u,settings:format)
        let buffer = AVAudioPCMBuffer(pcmFormat:file.processingFormat,frameCapacity:24000)!
        buffer.frameLength = 24000
        for i in 0..<24000 {buffer.floatChannelData![0][i] = 0.1*sin(Float(i)*0.1)}
        try file.write(from:buffer)
    }
    let p = try AVAudioPlayer(contentsOf:u)
    let board = NSPasteboard.withUniqueName()
    defer {board.releaseGlobally()}
    guard abs(p.duration-1)<0.001,copyClip(u,to:board),board.string(forType:.fileURL) == u.absoluteString else {exit(1)}
    print("WAV decode and private file clipboard passed")
} else {
    let app = NSApplication.shared
    let controller = Controller()
    app.delegate = controller
    app.setActivationPolicy(.regular)
    app.run()
}
