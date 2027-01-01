#!/bin/bash
# Starts an APK in an emulator, takes pictures, and fails when the game's page does not come up.
set -u
apk=$1; id=io.github.ttarner.stormcruiser; image="system-images;android-36;google_apis;x86_64"; export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
export ANDROID_AVD_HOME="$HOME/.android/avd"; mkdir -p pictures "$ANDROID_AVD_HOME"; sudo chmod 666 /dev/kvm
yes 2>/dev/null | sdkmanager --install emulator platform-tools "$image" >/dev/null || exit 1
echo no | avdmanager create avd -f -n sea -k "$image" -d pixel_7 >/dev/null || exit 1
sed -i "s/^disk.dataPartition.size.*//" "$ANDROID_AVD_HOME/sea.avd/config.ini"; echo "disk.dataPartition.size=2G" >> "$ANDROID_AVD_HOME/sea.avd/config.ini"
emulator -avd sea -no-window -no-audio -no-boot-anim -no-snapshot -memory 4096 -gpu swiftshader_indirect >pictures/emulator.txt 2>&1 &
timeout 300 adb wait-for-device shell 'until [ "$(getprop sys.boot_completed)" = 1 ]; do sleep 2; done' || { echo "The emulator did not start"; cat pictures/emulator.txt; df -h / | tail -1; exit 1; }
adb shell settings put global hide_error_dialogs 1; adb shell settings put secure immersive_mode_confirmations confirmed;      # no explanations by Android over the game
# the emulator has no graphics card that WebGPU accepts, so the WebView may draw in software here
adb root >/dev/null; adb wait-for-device; adb shell "echo '_ --enable-unsafe-webgpu --ignore-gpu-blocklist --use-webgpu-adapter=swiftshader' > /data/local/tmp/webview-command-line; chmod 644 /data/local/tmp/webview-command-line"
 adb shell dumpsys webviewupdate | grep -m1 "Current WebView package"
adb install "$apk" || exit 1
adb shell dumpsys package "$id" | grep -m2 -E "versionName|versionCode"
adb logcat -c; adb shell am start -W -n "$id/.MainActivity"
words=""; for i in $(seq 1 24); do
  sleep 5; adb shell uiautomator dump /sdcard/page.xml >/dev/null 2>&1; words=$(adb shell cat /sdcard/page.xml 2>/dev/null | grep -oE '(text|content-desc)="[^"]+"' | sort -u | tr '\n' ' ')
  case "$words" in *Voyage*|*"This device"*|*"found no usable"*|*"could not start"*) break;; esac
done
case "$words" in *Voyage*) sleep 30;; esac      # the sea takes a while without a graphics card
adb exec-out screencap -p > pictures/android.png; adb logcat -d > pictures/logcat.txt; echo "On the screen: $words"
adb shell pidof "$id" >/dev/null || { echo "The app is no longer running"; grep -A12 "FATAL EXCEPTION" pictures/logcat.txt; exit 1; }
case "$words" in *Voyage*) echo "The menu is up";; *"This device"*|*"found no usable"*) echo "::warning::The app runs, but this emulator has no WebGPU, so the sea was not drawn";; *) echo "The game did not come up"; grep -iE "chromium|capacitor|console" pictures/logcat.txt | grep -v nativeloader | cut -c1-300 | tail -30; exit 1;; esac
