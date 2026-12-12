#!/usr/bin/env bash
# पैरा हिसाब build. Needs JDK 17 and Android SDK build-tools 34 + platform android-34.
set -e
SDK=${ANDROID_HOME:-$HOME/Android/Sdk}
BT=$SDK/build-tools/34.0.0
AJ=$SDK/platforms/android-34/android.jar
APP=$(cd "$(dirname "$0")" && pwd)
OUT=$APP/build
rm -rf "$OUT"; mkdir -p "$OUT/gen" "$OUT/classes" "$OUT/dex"
"$BT/aapt2" compile --dir "$APP/res" -o "$OUT/res.zip"
"$BT/aapt2" link -o "$OUT/base.apk" -I "$AJ" --manifest "$APP/AndroidManifest.xml" \
  -R "$OUT/res.zip" -A "$APP/assets" --java "$OUT/gen" \
  --min-sdk-version 26 --target-sdk-version 34 --version-code 1 --version-name 1.0 --auto-add-overlay
javac -source 8 -target 8 -bootclasspath "$AJ" -classpath "$AJ" -d "$OUT/classes" \
  "$APP"/java/com/vishal/parahisab/*.java "$OUT"/gen/com/vishal/parahisab/R.java
"$BT/d8" --lib "$AJ" --min-api 26 --output "$OUT/dex" $(find "$OUT/classes" -name '*.class')
cp "$OUT/base.apk" "$OUT/unsigned.apk"
(cd "$OUT/dex" && zip -q ../unsigned.apk classes.dex)
"$BT/zipalign" -f 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"
"$BT/apksigner" sign --ks "$APP/keystore/parahisab.jks" --ks-pass pass:parahisab123 \
  --key-pass pass:parahisab123 --out "$OUT/Para-Hisaab.apk" "$OUT/aligned.apk"
echo "APK: $OUT/Para-Hisaab.apk"
