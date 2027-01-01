#!/bin/bash
# Starts the app in a simulator, takes pictures, and fails when it does not stay open.
set -u
id=io.github.ttarner.stormcruiser; mkdir -p pictures
xcodebuild -quiet -project ios/App/App.xcodeproj -scheme App -configuration Debug -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath build CODE_SIGNING_ALLOWED=NO build || exit 1
phone=$(xcrun simctl list devices available | grep -m1 -E "iPhone [0-9]+ \(" | grep -oE "[0-9A-F-]{36}"); xcrun simctl list devices available | grep "$phone"
xcrun simctl bootstatus "$phone" -b >/dev/null || exit 1
xcrun simctl install "$phone" build/Build/Products/Debug-iphonesimulator/App.app || exit 1
xcrun simctl launch --stdout="$PWD/pictures/ios.txt" --stderr="$PWD/pictures/ios-errors.txt" "$phone" "$id" || exit 1
for i in 20 60 120; do sleep $((i == 20 ? 20 : i == 60 ? 40 : 60)); xcrun simctl io "$phone" screenshot "pictures/ios-$i.png" 2>/dev/null; done
cp pictures/ios-120.png pictures/ios.png; tail -30 pictures/ios.txt pictures/ios-errors.txt
xcrun simctl spawn "$phone" launchctl list | grep "$id" || { echo "The app is no longer running"; exit 1; }
# the same game in Safari on the same simulator: what fails there too is the simulator, not the app
xcrun simctl openurl "$phone" https://ttarner.github.io/storm-cruiser/ && sleep 60 && xcrun simctl io "$phone" screenshot pictures/safari.png 2>/dev/null
exit 0
