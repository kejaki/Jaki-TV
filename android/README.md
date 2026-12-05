# Jaki TV (Android + Android TV)

Satu aplikasi untuk HP dan Android TV. Mengambil daftar channel dari `BASE_URL/api/channels`
(backend Next.js di Vercel) dan memutar HLS dengan Media3/ExoPlayer.

## Menjalankan
1. Buka folder ini di Android Studio (Ladybug atau lebih baru, JDK 17), tunggu Gradle sync.
2. Ganti `BASE_URL` di `app/build.gradle.kts` dengan alamat Vercel-mu.
3. Pilih emulator (HP, atau "Television (1080p)") atau perangkat asli, lalu Run.

## Membuat APK
Build > Build Bundle(s) / APK(s) > Build APK(s). Hasil: `app/build/outputs/apk/debug/app-debug.apk`.

## Pasang ke TV
- Flashdisk: salin APK, buka dengan File Manager di TV.
- ADB: `adb connect IP_TV:5555` lalu `adb install app-debug.apk`
  (aktifkan Opsi Developer > USB/Network debugging di TV).
- Atau "Send Files to TV" dari HP.

## Kontrol
- Panel terbuka: atas/bawah pilih channel, OK putar. Atas dari channel pertama ke chip grup.
- Saat menonton: atas/bawah (atau CH+/CH-) ganti channel, OK atau kiri buka daftar.
- HP: ketuk layar untuk membuka daftar.
