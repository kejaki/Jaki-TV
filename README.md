# IPTV Backend (Next.js + Neon Postgres)

## Setup
1. `npm install`
2. Buat database Postgres (Vercel → Storage/Marketplace → Neon), jalankan `schema.sql`.
3. Salin `.env.example` ke `.env.local` dan isi semua nilainya.
4. `npm run dev`, lalu deploy: `git push` ke repo yang terhubung ke Vercel
   (isi Environment Variables yang sama di dashboard Vercel).

## Halaman
- `/`       penonton (daftar channel + player, navigasi remote TV)
- `/admin`  kelola channel (login, impor M3U, tambah, edit, tes, hapus)

## Endpoint
Publik
- GET  /api/channels?q=&group=      daftar channel aktif (JSON)
- GET  /api/playlist[?token=]       playlist M3U untuk TiviMate/VLC/dll.

Admin (cookie sesi, login dulu)
- POST   /api/admin/login           { password }
- POST   /api/admin/logout
- GET    /api/admin/channels
- POST   /api/admin/channels        { name, url, logo?, grp?, tvg_id?, sort_order? }
- PATCH  /api/admin/channels/:id    field apa saja: name,url,logo,grp,tvg_id,sort_order,active
- DELETE /api/admin/channels/:id
- POST   /api/admin/import          { url } atau { text }  (impor M3U)
- POST   /api/admin/check           { ids: [..] }  (tes stream hidup/mati)

Cron
- GET /api/cron/check  tiap hari 03:00 UTC, otomatis menandai channel mati.

## Contoh (curl)
curl -c c.txt -X POST $URL/api/admin/login -H 'content-type: application/json' -d '{"password":"..."}'
curl -b c.txt -X POST $URL/api/admin/import -H 'content-type: application/json' -d '{"url":"https://contoh.com/list.m3u"}'
