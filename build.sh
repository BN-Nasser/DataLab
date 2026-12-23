#!/bin/bash
# Builds the signed release APK. Needs ~/android toolchain (JDK17, Gradle 8.7, Android SDK 34).
set -e
A=$HOME/android
export JAVA_HOME=$A/jdk-17.0.21.1+2 ANDROID_HOME=$A/sdk
export PATH=$JAVA_HOME/bin:$A/gradle-8.7/bin:$PATH
export DL_KEYSTORE=/downloads/app/keys/datalab-release.keystore
export DL_STORE_PASS=$(cat /downloads/app/keys/STORE_PASS.txt)
cd /downloads/app/android
gradle --no-daemon -q assembleRelease
cp app/build/outputs/apk/release/app-release.apk /downloads/app/DataLabMobile.apk
ls -la /downloads/app/DataLabMobile.apk
