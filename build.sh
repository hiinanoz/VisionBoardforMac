#!/bin/bash
# Vision Board'u derler: build/Vision Board.app
# Kullanım:  ./build.sh            → derle
#            ./build.sh install    → derle ve /Applications klasörüne kopyala
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v swiftc >/dev/null 2>&1; then
  echo "swiftc bulunamadı. Önce şunu çalıştır:  xcode-select --install"
  exit 1
fi

APP="build/Vision Board.app"
rm -rf build
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"

FLAGS=(-O -framework Cocoa -framework WebKit -framework ServiceManagement -framework UniformTypeIdentifiers)

echo "→ Derleniyor (Apple Silicon + Intel)…"
swiftc "${FLAGS[@]}" -target arm64-apple-macos12.0  Sources/*.swift -o build/VisionBoard-arm64
swiftc "${FLAGS[@]}" -target x86_64-apple-macos12.0 Sources/*.swift -o build/VisionBoard-x86_64
lipo -create build/VisionBoard-arm64 build/VisionBoard-x86_64 -output "$APP/Contents/MacOS/VisionBoard"
rm build/VisionBoard-arm64 build/VisionBoard-x86_64

cp Resources/Info.plist "$APP/Contents/Info.plist"
cp Resources/AppIcon.icns "$APP/Contents/Resources/"
cp -R Resources/web "$APP/Contents/Resources/web"

# Yerel (ad-hoc) imza — kendi Mac'inde çalıştırmak için yeterli.
codesign --force --deep --sign - "$APP" >/dev/null 2>&1 || true

echo "✓ Hazır: $APP"

if [[ "${1:-}" == "install" ]]; then
  pkill -x VisionBoard 2>/dev/null || true
  rm -rf "/Applications/Vision Board.app"
  cp -R "$APP" /Applications/
  echo "✓ /Applications/Vision Board.app kuruldu. Açılıyor…"
  open "/Applications/Vision Board.app"
fi
