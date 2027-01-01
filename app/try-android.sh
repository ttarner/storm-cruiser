#!/bin/bash
# Starts an APK in an emulator, takes a picture, and fails when the game's page does not come up.
set -u
apk=$1; id=io.github.ttarner.stormcruiser; image="system-images;android-36;google_apis;x86_64"; export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
export ANDROID_AVD_HOME="$HOME/.android/avd"; mkdir -p pictures "$ANDROID_AVD_HOME"; sudo chmod 666 /dev/kvm
phone() { timeout 60 adb "$@"; }
yes 2>/dev/null | sdkmanager --install emulator platform-tools "$image" >/dev/null || exit 1
echo no | avdmanager create avd -f -n sea -k "$image" -d pixel_7 >/dev/null || exit 1
sed -i "s/^disk.dataPartition.size.*//" "$ANDROID_AVD_HOME/sea.avd/config.ini"; echo "disk.dataPartition.size=2G" >> "$ANDROID_AVD_HOME/sea.avd/config.ini"
# SwiftShader, the usual choice, crashed in four of four trials with this page; lavapipe and SwANGLE in none of three
emulator -avd sea -no-window -no-audio -no-boot-anim -no-snapshot -memory 4096 -gpu lavapipe >pictures/emulator.txt 2>&1 &
up() { timeout 300 adb wait-for-device shell 'until [ "$(getprop sys.boot_completed)" = 1 ]; do sleep 2; done' || { echo "The emulator did not start"; cat pictures/emulator.txt; df -h / | tail -1; exit 1; }; }
up
# no explanations by Android over the game
phone shell settings put global hide_error_dialogs 1; phone shell settings put secure immersive_mode_confirmations confirmed
# WebGPU accepts no graphics card here, so the sea stays dark; look.js says so
phone shell dumpsys webviewupdate | grep -m1 "Current WebView package"
timeout 120 adb install "$apk" || exit 1
phone shell dumpsys package "$id" | grep -m2 -E "versionName|versionCode"
phone logcat -c; phone shell am start -W -n "$id/.MainActivity" | grep -E "Status|TotalTime"; sleep 5
phone forward tcp:9222 "localabstract:webview_devtools_remote_$(phone shell pidof "$id" | tr -d '\r')"
timeout 420 node look.js; ok=$?
phone exec-out screencap -p > pictures/android.png; phone logcat -d > pictures/logcat.txt
if [ $ok != 0 ]; then tail -15 pictures/emulator.txt; grep -A12 "FATAL EXCEPTION" pictures/logcat.txt; grep -iE "chromium|capacitor|console" pictures/logcat.txt | grep -v nativeloader | cut -c1-300 | tail -40; exit 1; fi
