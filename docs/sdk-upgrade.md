# Plan: Expo SDK 51 → 58 and Xcode 27

Status: planned, not started (19 Nov 2026). Nothing in the repo has changed
for it yet.

## Why

App Store Connect warned on build 36 (ITMS-90725): the app is built with the
iOS 26.5 SDK, and from **April 2027** uploads must be built with the iOS 27
SDK (Xcode 27). Build 36 itself is fine; this is a deadline, not a rejection.

We can't just switch the `eas.json` image to Xcode 27. Apps built with
Xcode 27 only launch on iOS 27 if they use the UIKit scene life cycle, and
Expo SDK 51 can't turn it on (see `docs/release.md`).

## Target: Expo SDK 58

- SDK 58 (stable, 58.0.26 at time of writing) uses the scene life cycle by
  default: `prebuild` generates `SceneDelegate.swift` and the
  `UIApplicationSceneManifest`.
- SDK 57 only has it as an opt-in (`expo-build-properties` →
  `ios.enableSceneSupport`, `expo@57.0.23`+). SDK 56 and older won't launch
  when built with Xcode 27, and no fix is coming. Going to 57 would mean
  upgrading twice.
- Scene rules: overrides on `ExpoAppDelegate` and `ExpoAppDelegateSubscriber`
  still work. Direct `UIApplicationDelegate` life cycle hooks,
  `UIScreen.main` and `UIApplication.shared.keyWindow` don't. App extensions
  aren't affected.

## What is already safe

- Local modules (`pledge-activity-labels`, `pledge-activity-report`,
  `pledge-glass`) use none of the APIs scenes break.
- The four Screen Time extensions in `targets/` aren't touched by the scene
  change.
- `plugins/with-pods-deployment-target.js` already raises pods to iOS 15.1+
  for Xcode 27.

## What changes

| Area | Now | After | Work |
| --- | --- | --- | --- |
| Expo / RN / React | 51 / 0.74.5 / 18.2 | 58 / ~0.88 / 19 | New Architecture is mandatory (the old one was removed) |
| Node | 20 | 22.13+ (SDK 58 `engines`) | PATH, CLAUDE.md, docs |
| Xcode on the Mac | 26.6 | 27 | Install it, so local builds match EAS |
| `react-native-device-activity` | pkg.pr.new commit `114e1a0` | 0.6.x (peer: RN ≥ 0.76, expo ≥ 52) | **Riskiest part.** Check that our commit's fix is in 0.6.x. Re-check the copied `ActivityMonitorExtension`, event naming/storage keys and `home.controller.ts` enforcement |
| `@kingstinct/expo-apple-targets` + patch | 0.1.19 | check if still maintained or replaced | Builds all four extension targets |
| `expo-av` (`Video` in onboarding, set-purpose, seal) | 14 | `expo-video` | expo-av is deprecated; small rewrite |
| `expo-task-manager` (`src/services/devices.ts`) | 11.8 | check `expo-background-task` | |
| Reanimated | 3.10 | 4.x + `react-native-worklets` | Babel plugin changes |
| Stripe RN | 0.39 | 0.85 | Config plugin / API changes |
| `@react-native-firebase/app` | 21 | 27 | |
| Google Sign-In | 13 | 17 | |
| `@react-navigation/stack` | 6 | 7 | Check the custom crossfade |
| Patches (`expo-device`, `expo-localization`, `expo-dev-menu`) | iOS 26 SDK fixes | probably fixed upstream | Delete if so |
| `expo-cli` devDependency | 6.3 | remove | Long deprecated |

## Order of work

1. Switch to Node 22; install Xcode 27 on the Mac.
2. `npx expo install expo@^58 --fix`, then bump the rest one at a time.
   Get `npx tsc --noEmit` clean.
3. `npx expo prebuild --platform ios --clean --no-install && (cd ios && pod install)`,
   then build in the iPhone 17 Pro simulator: launch under scenes, UI,
   Stripe, Apple/Google sign-in, notifications.
4. Dev client on the owner's phone and the full Screen Time pass: picking
   apps, the limit, tick/`limitReached`/blocking events, shields and shield
   actions, early unlock charging, the report extension, time back.
5. Change the `eas.json` image to Xcode 27 and send a TestFlight build.
   Confirm the ITMS-90725 warning is gone.
6. Update `docs/release.md`, `docs/architecture.md` and CLAUDE.md
   (Node, Xcode, the image), and remove this file or mark it done.

Ship the upgrade as its own TestFlight build, not mixed with feature work.
Most of the time goes into step 4, because only the phone can test Screen
Time.

## Open question

CLAUDE.md says `master` is the only branch. Do the upgrade on `master` in
small commits with no TestFlight build until step 4 passes, or use a
temporary branch? Owner to decide.

## Sources

- Expo FYI, iOS scene life cycle: https://github.com/expo/fyi/blob/main/ios-scene-lifecycle.md
- expo/expo #46663, SDK 56 apps fail to launch on Xcode 27: https://github.com/expo/expo/issues/46663
- Expo SDK 58 beta changelog: https://expo.dev/changelog/sdk-58-beta
