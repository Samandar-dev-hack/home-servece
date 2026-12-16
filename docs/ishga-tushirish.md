# Ishga tushirish

Loyihani o'z kompyuteringizda ishga tushirish tartibi (Windows, Node 26, pnpm 9.15.0).

## Baza

Loyihaning o'z PostgreSQL nusxasi bor: `D:\home-service-db`, port `5433`. Tokzor loyihasining `5432` dagi bazasiga ulanilmaydi.

| Buyruq | Nima qiladi |
|---|---|
| `pnpm db:start` | Bazani ishga tushiradi (allaqachon ishlayotgan bo'lsa, tegmaydi) |
| `pnpm db:stop` | Bazani to'xtatadi |
| `pnpm db:status` | Baza ishlayotganini ko'rsatadi |

`pnpm dev:api` o'zi ham avval `pnpm db:start` ni ishga tushiradi.

## Birinchi marta

1. Paketlarni o'rnating: `pnpm install`
2. `.env.example` faylidan nusxa olib, `apps/api/.env` faylini yarating va to'ldiring. Kalitlar: `DATABASE_URL`, `JWT_SECRET`, `PORT`, `BCRYPT_COST`, `THROTTLE_LIMIT`, `ADMIN_EMAIL`, `ADMIN_PHONE`, `ADMIN_PASSWORD`, `ADMIN_NAME`, `EMAIL_PROVIDER`, `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_DAILY_BUDGET`. Qiymatlar git'ga tushmaydi.
3. Bazani ishga tushiring: `pnpm db:start`
4. Jadvallarni yarating: `pnpm --filter api exec prisma migrate deploy`
5. Adminni yarating (`ADMIN_EMAIL`, `ADMIN_PHONE`, `ADMIN_PASSWORD`, `ADMIN_NAME` qiymatlari `.env` dan olinadi): `pnpm --filter api seed:admin`.
   Admin `ADMIN_EMAIL` va `ADMIN_PASSWORD` bilan kiradi; `ADMIN_PHONE` faqat aloqa raqami.

### JWT_SECRET yaratish

Kamida 32 belgi kerak. Tasodifiy qiymat:

```
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

`apps/api/.env` va `apps/api/.env.test` uchun alohida qiymat oling. Qiymatlarni hech qayerga yozib qoldirmang va git'ga qo'shmang.

### Test muhiti

Testlar faqat bazaning `test` sxemasida ishlaydi. `apps/api/.env.test` faylini `.env.example` dan nusxa olib yarating va quyidagicha o'zgartiring:

- `DATABASE_URL` oxiriga `?schema=test` qo'shing (manzil asosiy `.env` dagi bilan bir xil, sxema `test`);
- `BCRYPT_COST=4` (testlar tezroq ishlaydi);
- `THROTTLE_LIMIT=1000` (testlar urinish chegarasiga tushmaydi);
- `JWT_SECRET` uchun o'zining alohida qiymati.

Bu fayl ham git'ga tushmaydi.

### Email kodlar

Kirish email va parol bilan bo'ladi. Ro'yxatdan o'tish va parolni tiklashda emailga 6 xonali kod yuboriladi
(mavzu `Home Service tasdiqlash kodi`). Telefon raqam aloqa uchun so'raladi, kirish uchun ishlatilmaydi. Qaysi yo'l
bilan yuborilishini `apps/api/.env` dagi `EMAIL_PROVIDER` belgilaydi:

- `EMAIL_PROVIDER=console` (yoki bo'sh): xat hech qayerga ketmaydi, kod `pnpm dev:api` ishlab turgan oynada
  `EMAIL → ism@example.com : Tasdiqlash kodingiz: 123456. …` qatori bo'lib chiqadi. Sinov uchun shu koddan
  foydalaning. `NODE_ENV=production` da bu yo'l ishlamaydi: API ishga tushmaydi.
- `EMAIL_PROVIDER=resend`: haqiqiy xat Resend (resend.com) orqali ketadi. Yana kerak: `RESEND_API_KEY` (Resend
  hisobidagi API kalit) va `EMAIL_FROM` (jo'natuvchi, masalan `Home Service <kod@sizning-domen.uz>`; domen Resend'da
  tasdiqlangan bo'lishi kerak). Ular bo'sh bo'lsa, API ishga tushmaydi.

`EMAIL_DAILY_BUDGET`: oxirgi 24 soatda hamma emaillarga jami nechta kod berilishi mumkin (bo'sh bo'lsa `500`). Shu
songa yetganda yangi kod so'rovlari `EMAIL_UNAVAILABLE` bilan rad etiladi va API oynasiga xato qatori yoziladi; bu
Resend'ning bepul chegarasini himoya qiladi. Bundan tashqari bitta emailga 10 daqiqada ko'pi bilan 3 ta, 24 soatda
10 ta xat va 15 ta noto'g'ri kod urinishi bor.

`.env` o'zgargandan keyin API ni qayta ishga tushiring. Testlar hech qachon xat yubormaydi va tarmoqqa chiqmaydi.

### Baza porti

Klasterning `5433` porti `D:\home-service-db\data\postgresql.conf` faylida belgilangan. `PG_PORT` o'zgaruvchisi faqat `pnpm db:*` skriptiga bazani qaysi portdan tekshirishni aytadi, portning o'zini o'zgartirmaydi.

## Har kuni

Ikkita alohida oynada:

- `pnpm dev:api`: API, `http://localhost:4020/api/health`
- `pnpm dev:web`: sayt, `http://localhost:5190`

Sayt `/api` so'rovlarini API ga o'zi yo'naltiradi.

## Telefonda ochish

1. Telefon va kompyuter bitta Wi-Fi'da bo'lsin (yoki kompyuter telefonning hotspotiga ulangan bo'lsin).
2. `pnpm dev:web` o'rniga `pnpm dev:telefon` ni ishga tushiring: sayt tarmoqqa ochiq bo'ladi va terminalda
   `Network: http://…:5190/` qatori chiqadi.
3. Telefonda shu `Network` manzilini oching. API alohida sozlanmaydi: sayt so'rovlarni kompyuterdagi API ga o'zi
   uzatadi.

Windows birinchi marta «Node.js ga ruxsat berilsinmi?» deb so'rasa, faqat o'zingizning tarmog'ingiz uchun ruxsat
bering. Tarmoq yoki kompyuter manzili o'zgarsa, terminaldagi yangi `Network` manzilini oching.

## Testlar

- Hammasi: `pnpm test`
- Faqat sayt: `pnpm --filter web test`
- Faqat API: `pnpm --filter api test`
- Tur tekshiruvi: `pnpm typecheck`
