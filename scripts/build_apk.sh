#!/bin/bash
# Builds the Flutter APK in release mode.
# Usage: ./build_apk.sh

cd mobile || exit
echo "Building Flutter APK..."
flutter build apk --release

echo "Build complete. APK located at: mobile/build/app/outputs/flutter-apk/app-release.apk"
