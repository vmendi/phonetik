#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
app="$HOME/Library/Developer/Phonetik/Build/Phonetik Recorder.app"
mkdir -p "$app/Contents/MacOS"
plutil -lint Info.plist
cp Info.plist "$app/Contents/Info.plist"
swiftc -target arm64-apple-macos14.0 Recorder.swift -o "$app/Contents/MacOS/Recorder"
codesign --force --sign - "$app"
codesign --verify --strict "$app"
"$app/Contents/MacOS/Recorder" --self-test
