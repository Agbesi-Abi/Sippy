# Sippy – water intake tracker

Sippy is a simple, offline water tracker for Android, built with Expo (React Native) and monetized with Google AdMob.

## Features
- **Today screen:** a progress ring, quick-add buttons (150/250/500 ml or 8/12/16 oz), a custom amount option, and today's log with delete.
- **"Goal reached" celebration:** appears once a day, with haptics.
- **History:** your streak, 7-day average, goals hit, and a 7-day bar chart.
- **30-day stats** (chart, monthly average, best day, total). A rewarded ad unlocks them for 24 hours.
- **Reminders:** a notification every 1, 2 or 3 hours between your wake-up time and bedtime.
- **Units and goal:** switch between ml and oz, and adjust your daily goal.
- **Privacy:** all data stays on the phone, and the app shows Google's consent form for EEA/UK users.

## Where the ads are (policy-safe)
| Format | Where | Rules |
|---|---|---|
| Anchored adaptive banner | Bottom of Today and History, above the tab bar | Has its own strip, away from buttons |
| Interstitial | After closing "Goal reached", and when opening History | Never in the first 60 s; at most one every 3 min |
| Rewarded | "Unlock 30-day stats" button on History | Optional; the reward is granted only when the SDK confirms it was earned |

You can change the pacing in `src/ads/config.ts`.

## Project layout
```
src/app/_layout.tsx      Tabs, providers, reminder syncing
src/app/index.tsx        Today
src/app/history.tsx      History + rewarded unlock
src/app/settings.tsx     Goal, units, reminders, privacy, reset
src/ads/                 AdMob config, consent + interstitial pacing, banner
src/lib/                 Storage (AsyncStorage), dates, units, reminders
```

## 1. Run it on your phone
AdMob uses native code, so the app **won't run in Expo Go**. You need a development build.

```bash
npm install
npx eas-cli@latest login
npx eas-cli@latest build --profile development --platform android   # gives you an APK to install
npx expo start                                                     # then open the app on your phone
```
If you have Android Studio installed, you can use `npx expo run:android` instead.

In development builds, **Google's test ads** always show, so tapping them is safe.

## 2. Before you publish
1. **Package name:** in `app.json`, change `com.yourname.sippy` to something unique, e.g. `com.<yourname>.sippy`. You can't change it after you upload to Play.
2. **AdMob:**
   - Create the app in AdMob and copy its **App ID** (`ca-app-pub-…~…`) into `app.json` → `react-native-google-mobile-ads` → `androidAppId`.
   - Create 3 ad units (Banner, Interstitial, Rewarded) and paste their IDs into `src/ads/config.ts` → `PRODUCTION_UNITS`.
   - Set up the privacy/consent message (AdMob → Privacy & messaging → European regulations) so the consent form shows for EEA/UK users.
   - **Never tap your own live ads.** Add your phone as a test device in AdMob.
3. **app-ads.txt:** AdMob will ask you to host this file on the website you list as the developer site in Play Console.

## 3. Build for Google Play
```bash
npx eas-cli@latest build --profile production --platform android   # produces an .aab
```
Upload the `.aab` in Play Console. Then:
- **Data safety form:** declare that the app uses the Google Mobile Ads SDK (it collects the device/advertising ID for ads). Drink data stays on the device and is not collected.
- **Ads declaration:** "Yes, my app contains ads".
- **Privacy policy URL:** required because the app shows ads.
- **New personal developer accounts:** run a **closed test with 12+ testers for 14 days** before you can apply for production access.

For each update, bump `version` and `android.versionCode` in `app.json`.

## Notes
- `.npmrc` sets `legacy-peer-deps=true`. This works around a web-only peer-dependency conflict (`react-dom`) that doesn't affect Android builds.
- Water goals are general guidance and not medical advice.
