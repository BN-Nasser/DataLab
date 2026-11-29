#!/bin/bash
# Builds the DataLab release APK. Needs JDK 17, Gradle 8.7 and the Android SDK 34 (set ANDROID_HOME, or sdk.dir in android/local.properties).
# Set DL_KEYSTORE and DL_STORE_PASS to sign; without them the APK is unsigned.
set -e
cd "$(dirname "$0")/android"
gradle --no-daemon -q assembleRelease
ls -la app/build/outputs/apk/release/
