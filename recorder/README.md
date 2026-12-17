# Phonetik Recorder for Mac

The optional recorder runs independently of Chrome. On Apple silicon with macOS 14 or later and the Xcode Command Line Tools, run these commands from the repository root.

```sh
./recorder/build.sh
open "$HOME/Library/Developer/Phonetik/Build/Phonetik Recorder.app"
```

The build signs the app locally and tests WAV decoding and file copying with synthetic audio and a private clipboard. The test leaves your microphone and normal clipboard untouched.

Click **Record** and allow microphone access to capture your voice. **Stop & Copy** replaces the clipboard with a WAV file you can paste into chat. You can also use **Drag WAV**. Clips stay in the Mac’s temporary PhonetikClips folder until removed. Use **Finder** to locate the latest clip.

Build products stay outside iCloud Drive because synced app bundles can acquire Finder metadata that prevents code signing.
