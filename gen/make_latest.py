# Usage: python3 gen/make_latest.py APK VERSIONCODE VERSIONNAME "notes" > latest.json
# Publish APK as asset DataLab.apk and latest.json in the newest GitHub Release of BN-Nasser/DataLab.
import sys, hashlib, json
apk, vc, vn, notes = sys.argv[1:5]
import os
d={"versionCode": int(vc), "versionName": vn, "notes": notes, "sha256": hashlib.sha256(open(apk, 'rb').read()).hexdigest(),
  "apkUrl": "https://github.com/BN-Nasser/DataLab/releases/latest/download/DataLab.apk"}
if len(sys.argv) > 5: d["terminal"] = json.load(open(sys.argv[5]))
print(json.dumps(d, indent=2))
