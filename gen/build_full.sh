#!/bin/bash
# FULL OFFLINE build: bundles Pyodide + 97 packages + Alpine ISO. Usage: gen/build_full.sh VERSIONCODE
# Output: /downloads/app/DataLabMobile-full.apk. Restores build.gradle afterwards.
set -e
VC=${1:-13}
cd /downloads/app
export PATH=$HOME/android/sdk/build-tools/34.0.0:$PATH JAVA_HOME=$HOME/android/jdk-17.0.21.1+2
W=android/app/src/main/assets/www
rm -rf $W; cp -r www $W; rm -f $W/package.json
python3 gen/full_pack.py $W/vendor/pyodide
echo FULL > $W/fullbuild.flag
cp android/app/build.gradle /tmp/build.gradle.bak
sed -i "s/versionCode [0-9]*/versionCode $VC/" android/app/build.gradle
trap 'cp /tmp/build.gradle.bak android/app/build.gradle' EXIT
./build.sh
mv DataLabMobile.apk DataLabMobile-full.apk
apksigner verify --print-certs DataLabMobile-full.apk | grep SHA-256
aapt dump badging DataLabMobile-full.apk | head -1
ls -l DataLabMobile-full.apk; sha256sum DataLabMobile-full.apk
