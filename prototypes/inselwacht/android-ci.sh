#!/usr/bin/env bash
# Test build only. No account, release key or publishing step.
set -euo pipefail
: "${RUNNER_TEMP:?}" "${ANDROID_HOME:?}" "${JAVA_HOME_17_X64:?}"
project="$PWD"
export JAVA_HOME="$JAVA_HOME_17_X64"
export PATH="$JAVA_HOME/bin:$PATH"
templates="$HOME/.local/share/godot/export_templates/4.7.2.stable"
settings="$HOME/.config/godot"
mkdir -p "$templates" "$settings" "$RUNNER_TEMP/android"
cd "$RUNNER_TEMP/android"
release=https://github.com/godotengine/godot-builds/releases/download/4.7.2-stable
editor=Godot_v4.7.2-stable_linux.x86_64
pack=Godot_v4.7.2-stable_export_templates.tpz
curl --fail --location --retry 2 -sS -O "$release/$editor.zip"
echo "cadd3204e728a35d3f13adb7fd0d7902636b79f6b95c40c265eb73b6c35329e4  $editor.zip" | sha256sum --check
unzip -q "$editor.zip"
curl --fail --location --retry 2 -sS -O "$release/SHA512-SUMS.txt"
curl --fail --location --retry 2 -sS -O "$release/$pack"
grep -F "$pack" SHA512-SUMS.txt | sha512sum --check
unzip -jq "$pack" templates/android_debug.apk templates/android_release.apk -d "$templates"
keytool -genkeypair -keystore "$PWD/test.keystore" -storepass android -alias androiddebugkey -keypass android -keyalg RSA -keysize 2048 -validity 90 -dname "CN=Android Debug,O=Android,C=US"
cat > "$settings/editor_settings-4.7.tres" <<EOF
[gd_resource type="EditorSettings" format=3]

[resource]
export/android/android_sdk_path = "$ANDROID_HOME"
export/android/java_sdk_path = "$JAVA_HOME"
export/android/debug_keystore = "$PWD/test.keystore"
export/android/debug_keystore_user = "androiddebugkey"
export/android/debug_keystore_pass = "android"
EOF
"./$editor" --headless --path "$project" --import
"./$editor" --headless --path "$project" --export-debug Android "$RUNNER_TEMP/Inselwacht.apk" 2>&1 | tee export.log
if grep -E "^ERROR:|^SCRIPT ERROR:" export.log; then exit 1; fi
tools=$(find "$ANDROID_HOME/build-tools" -name apksigner | sort -V | tail -1)
"$tools" verify --verbose "$RUNNER_TEMP/Inselwacht.apk"
"${tools%/*}/aapt" dump badging "$RUNNER_TEMP/Inselwacht.apk" > metadata.txt
grep -F "package: name='de.thetwokings.inselwacht.preview'" metadata.txt
grep -F "native-code: 'arm64-v8a'" metadata.txt
if grep -F 'android.permission.INTERNET' metadata.txt; then exit 1; fi
sha256sum "$RUNNER_TEMP/Inselwacht.apk"
