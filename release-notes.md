# पैरा हिसाब v1.0

Pehla version. Vishal ke para (bori) hisaab workbook ka app.

**Kya hai:**
- होम - ek line me faisla: "stock karne se ₹1,700 kam", saath me barabari ka rate.
- तुलना - side-by-side table farq column ke saath, mahine ki trip vs stock cycle, "paisa kitne din phansa", aur rate badalne ki table.
- आंकड़े - saare numbers **ek hi jagah**: bori, kharid rate, dono bikri rate, dono trip ka diesel + labour, kiraya, stock me din.
- ट्रिप लॉग - har trip ek line me, munafa apne aap, mahine ka filter aur kul jod.

**Workbook ki galtiyan jo theek ho gayi:**
- Ek hi number 5 sheet me type karne ki zarurat nahi - ab ek jagah.
- Ek hi trip ka diesel do rate (₹3,000 aur ₹2,500) - ab har trip ka diesel ek hi input, aisa ho hi nahi sakta.
- Haath se type kiye summary points - ab verdict aur saare numbers calculate hote hain.
- #DIV/0! - koi bhi division guard hai, 0 bori ya 0 din par "-" dikhta hai.

**Technical:**
- Package `com.vishal.parahisab`, minSdk 26 (Android 8+), targetSdk 34, koi permission nahi, poora offline.
- Plain Java + WebView, koi library nahi. Data phone me hi (SharedPreferences).
- APK ~125 KB.
