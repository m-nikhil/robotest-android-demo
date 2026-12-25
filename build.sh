#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
tools="${ANDROID_HOME:?Set ANDROID_HOME}/build-tools/35.0.0"
platform="$ANDROID_HOME/platforms/android-35/android.jar"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/classes"
javac --release 8 -cp "$platform" -d "$tmp/classes" app/CheckoutActivity.java
"$tools/d8" --min-api 26 --lib "$platform" --output "$tmp" "$tmp"/classes/com/example/shop/*.class
"$tools/aapt2" link -I "$platform" --manifest app/AndroidManifest.xml -o "$tmp/base.apk"
(cd "$tmp" && zip -q base.apk classes.dex)
"$tools/zipalign" -f 4 "$tmp/base.apk" "$tmp/aligned.apk"
export DEMO_PASS=$(openssl rand -hex 16)
keytool -genkeypair -alias demo -keyalg RSA -validity 30 -keystore "$tmp/debug.p12" -storepass:env DEMO_PASS -dname 'CN=Checkout Demo'
"$tools/apksigner" sign --ks "$tmp/debug.p12" --ks-pass env:DEMO_PASS --out checkout.apk "$tmp/aligned.apk"
"$tools/apksigner" verify checkout.apk
