# पैरा हिसाब (Para Hisaab) v1.0

Vishal ke Excel workbook (पैराकुट्टी बिज़नेस हिसाब) ka app. Ek lot ke do tareeke -
**seedha bechna** aur **stock karke bechna** - dono ka munafa nikal ke tulna karta hai,
aur har asli trip ka log rakhta hai.

## App me kya hai

- **होम** - aaj ka faisla ek line me: "stock karne se ₹1,700 kam". Neeche dono taraf ka munafa,
  per bori / per trip munafa, break-even rate, munafa %, aur "hafte me 2 trip vs ek stock cycle".
- **तुलना** - side-by-side table (kharch, bikri, munafa, per bori, per trip, break-even, %)
  farq column ke saath; mahine me 1-10 trip vs stock cycle; "paisa kitne din phansa" table;
  aur "rate badle to" tab me rate table (kaunse rate par stock aage nikalta hai) + bori kam hone ka table.
- **आंकड़े** - sab numbers **ek hi jagah**. Bori, kharid rate, dono bikri rate, dono trip ka
  diesel + labour, saalana kiraya + gadi (per-lot kiraya apne aap), stock me din.
  Jo badloge, sab screen turant badal jayengi.
- **ट्रिप लॉग** - har trip ek line me: tarikh, bori, kharid/bikri rate, diesel, labour, kiraya,
  anya. Munafa apne aap. Mahine ka filter, kul munafa, seedha vs stock ka bantwara.

## Workbook ki jo galtiyan theek ki gayi hain

1. **Ek number paanch jagah** - workbook me bori aur rate 5 sheet me type the. App me ek jagah.
2. **Diesel do rate** - ek hi trip ka diesel workbook me ₹3,000 aur ₹2,500 tha. App me har trip
   ka diesel ek hi input hai, isliye aisa ho hi nahi sakta.
3. **Haath se type kiye 10 bullet** - workbook ke summary points purane ho jate the. App me
   verdict, sab numbers aur tulna **calculate** hote hain, typed nahi.
4. **#DIV/0!** - koi bhi division guard hai; 0 bori ya 0 din par "-" dikhta hai, error nahi.

## Technical

- Plain Java + WebView (koi library nahi). UI: `assets/index.html`, `assets/app.css`, `assets/app.js`.
- Data phone me hi: SharedPreferences (`para-hisaab/state`) + localStorage backup. Internet ki zarurat nahi.
- Native bridge: `java/com/vishal/parahisab/MainActivity.java` - `Android.getState()` / `Android.setState(json)`.
- minSdk 26 (Android 8+), targetSdk 34. Package `com.vishal.parahisab`. Koi permission nahi.
- App ~125 KB.

## Build

1. JDK 17 + Android SDK build-tools 34 + platform android-34 chahiye.
2. `bash build.sh` (aapt2 -> javac -> d8 -> zipalign -> apksigner).
3. Signing key: `keystore/parahisab.jks`, alias `parahisab`, store/key password `parahisab123`.
   **Isko sambhal ke rakho** - agla update isi key se sign hona chahiye, warna phone update reject karega.
