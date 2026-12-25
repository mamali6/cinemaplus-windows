# CinemaPlus for Windows (v2.18.0)

کلاینت دسکتاپ ویندوز **سینما پلاس** بر پایه Electron با رابط کاربری Farsify RTL، ادغام ۷ موتور سینمایی، همگام‌سازی ابری با اندروید (`panel.netvds.ir`)، پروکسی زنده FFmpeg برای پخش فیلم‌های AC3/E-AC3/DTS و انتخاب ترک صوتی (دوبله/زبان اصلی) با `ffprobe`.

## ساختار
- `src/main.js` — پروسه اصلی Electron، پل شبکه غیرهمگام Node، مدیریت دانلود، پروکسی زنده FFmpeg و `ffprobe`
- `src/preload.js` — پل `window.AndroidBridge` سازگار با نسخه اندروید
- `www/` — رابط کاربری مشترک (`index.html`, `style.css`, `app.js`, `farsify-ui.js`)
