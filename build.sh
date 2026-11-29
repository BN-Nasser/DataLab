#!/bin/bash
# Builds a DataLab release APK. Needs JDK 17, Gradle 8.7 and the Android SDK 34 (ANDROID_HOME, or sdk.dir in android/local.properties).
# Usage: ./build.sh [store|github]   (default: store)
#   store  = for app stores (F-Droid): no in-app updater, no REQUEST_INSTALL_PACKAGES. Output: app-store-release-unsigned.apk
#   github = the build published on GitHub releases (in-app updater).
# Set DL_KEYSTORE and DL_STORE_PASS to sign; without them the APK is unsigned.
set -e
F=${1:-store}
cd "$(dirname "$0")/android"
if [ "$F" = github ]; then T=assembleGithubRelease; else F=store; T=assembleStoreRelease; fi
gradle --no-daemon -q $T
ls -la app/build/outputs/apk/$F/release/
