# Home Service — hozirgi holat

> **Har sessiya shu fayldan boshlanadi.** Kodni boshidan o'qish shart emas: bu yerda nima bor, qayerda va keyin nima
> qilinishi yozilgan. Har tugagan ishdan keyin shu fayl yangilanadi va `sessiyalar.md` ga qator qo'shiladi.
> Oxirgi yangilanish: **2026-12-16**.

## Qisqacha

Uyga elektrik va santexnik chaqirish xizmati. Hozir: Toshkent, oddiy mijoz, 6 til. Sayt telefon uchun quriladi
(kompyuterda telefon ramkasida ko'rinadi). GitHub: `Samandar-dev-hack/home-servece`, tarmoq `main`, har tugagan
ish push qilinadi. Serverga hali chiqarilmagan.

## Hujjatlar

| Fayl | Nima uchun |
|---|---|
| `docs/holat.md` | Shu fayl: hozirgi holat va keyingi qadam |
| `docs/sessiyalar.md` | Har sessiyada nima qilingani (qisqa) |
| `docs/loyiha-rejasi.md` | Mahsulot qarorlari va qoidalari |
| `docs/yol-xaritasi.md` | Bosqichlar, ekranlar ro'yxati, ✅/⬜ belgilar, muddat |
| `docs/rejalar/` | Har ishning aniq rejasi; `*-natija.md` — qoldirilgan izohlar |
| `docs/ishga-tushirish.md` | Kompyuterda ishga tushirish, `.env` kalitlari, testlar |

## Kod xaritasi

**Server — `apps/api` (NestJS 11, Prisma 6, PostgreSQL)**

| Joy | Nima |
|---|---|
| `src/main.ts`, `src/app.factory.ts` | `.env` ni o'qish, `createApp()`: `/api` prefiks, cookie, xato filtri |
| `src/error.filter.ts`, `src/common/http-errors.ts`, `src/body-parse-error.ts` | Hamma xato `{code, message}` (o'zbekcha) |
| `src/auth/` | Ro'yxatdan o'tish, kirish, chiqish, `me`, kod bilan tasdiqlash, parolni tiklash, `AuthGuard`, `RolesGuard`, xato jadvali `auth.errors.ts` |
| `src/admin/` | `GET /api/admin/overview`, `ensureAdmin` |
| `src/prisma/`, `prisma/schema.prisma`, `prisma/migrations/` | Baza; qo'llangan migratsiyalar tahrirlanmaydi |
| `prisma/seed-admin.ts` | `pnpm --filter api seed:admin` — adminni `.env` dan yaratadi |
| `test/` | Jest testlari, faqat `test` sxemasida |

**Sayt — `apps/web` (React 19, Vite 7, Tailwind 4, TanStack Query 5)**

| Joy | Nima |
|---|---|
| `src/main.tsx`, `src/routes.tsx`, `src/AppProviders.tsx` | Kirish nuqtasi, yo'llar, til va tema provayderlari |
| `src/components/PhoneShell.tsx` | Kompyuterda telefon ramkasi (sichqonchali ekran ≥ 600 px) |
| `src/auth/` | `useMe` va boshqa hooklar, `RequireRole`, rol bo'yicha bosh sahifa, teskari sanash |
| `src/api/client.ts`, `src/api/errors.ts` | `api()` va xato kodini tanlangan tildagi matnga aylantirish |
| `src/i18n/` | 6 til lug'ati (`uz` asosiy, `kk`, `ky`, `tg`, `ru`, `en`), til tugmasi |
| `src/theme/` | Tun/kun ko'rinishi |
| `src/catalog/categories.ts` | Elektrik va Santexnik xizmatlari ro'yxati |
| `src/pages/` | Kirish, ro'yxatdan o'tish, parolni tiklash, mijoz/usta/admin bosh sahifalari, bo'lim sahifasi |
| `src/components/` | `Button`, `Field`, `FormError`, `CodeStep`, `AppHeader`, `AuthLayout`, `LanguageSwitcher`, `ThemeToggle`, bayroqlar |

**Boshqalar:** `scripts/db.mjs` (`pnpm db:start|stop|status` — loyihaning o'z Postgres'i `D:\home-service-db`, port
5433), `dizayn/` (logo va ekran qoralamalari).

## Ishga tushirish (qisqa)

`pnpm dev:api` (bazani ham yoqadi) va `pnpm dev:telefon` (sayt, telefondan ham ochiladi) — ikkita oynada.
Sayt `http://localhost:5190`. Sinovda tasdiqlash kodi `pnpm dev:api` oynasida chiqadi. Testlar: `pnpm test`.
To'liq: `docs/ishga-tushirish.md`.

## Tayyor

- 0-bosqich: kirish, uch rol (mijoz, usta, admin), rol bo'yicha sahifalar, admin hisobi.
- Mijozda Elektrik va Santexnik bo'limlari va xizmatlar ro'yxati (buyurtma hali yo'q).
- 6 til (bayroqli tugma), tun/kun ko'rinishi, server xatolari tanlangan tilda.
- Kompyuterda telefon ramkasi; telefonda Wi-Fi orqali ochish (`pnpm dev:telefon`).
- **Kirish email + parol** (Samandar qarori, 2026-12-16, SMS o'rniga): ro'yxatdan o'tish va parolni tiklash emailga
  kelgan 6 xonali kod bilan; telefon faqat aloqa uchun (takrorlanishi mumkin). Reja `docs/rejalar/2026-12-16-email-kirish.md`.
  Sinovda kod `pnpm dev:api` oynasida `EMAIL → … : Tasdiqlash kodingiz: 123456` qatori bo'lib chiqadi.
- Demo hisoblar (faqat lokal bazada): `demo.mijoz@example.com`, `demo.usta@example.com`, admin `.env` dagi
  `ADMIN_EMAIL`; parollar `C:\Users\Админ\Desktop\home-service-demo-hisoblar.txt` da (git'da yo'q).

## Hozir ketayotgan ish

Yo'q — keyingi qadamni Samandar tanlaydi.

## Keyingi qadamlar

1. 1-bosqich — mijoz buyurtmasi (yo'l xaritasi, 5-bo'lim). Avval dizayn, keyin reja.
2. Ochiq: ro'yxatdan o'tishdagi telefon izohi («Usta siz bilan shu raqam orqali bog'lanadi») usta bo'lib ro'yxatdan
   o'tayotganga ham chiqadi — Samandar bilan matnni kelishish.

## Ochiq savollar (Samandar)

1. Platforma foizi necha foiz?
2. Toshkent uchun xizmatlar narxlari.
3. Usta haqi: foiz ayirilgani yetarlimi yoki baho uchun bonus ham bo'ladimi?

## Ishga tushirishdan oldin (5-bosqich)

- Email xizmati (Resend) hisobi, haqiqiy xat sinovi; `EMAIL_DAILY_BUDGET` ni xizmatning kunlik chegarasiga
  moslash (Resend bepul tarifi kuniga taxminan 100 xat — tekshirish).
- Migratsiya `20261216120000_email_login` hamma foydalanuvchilarni o'chiradi — haqiqiy foydalanuvchilari bor bazaga
  hech qachon qo'llanmasin (hozir server bazasi yo'q, shuning uchun xavfsiz).
- Kod suiiste'moliga qarshi himoya: bitta manzilni 15 noto'g'ri urinish bilan 24 soatga bloklash, umumiy kunlik
  byudjetni tugatish, `ali+1@gmail.com` kabi taxalluslar bilan cheklovni aylanib o'tish — «robot emasman»
  tekshiruvi va/yoki IP bo'yicha kunlik chegara.
- Proksi sozlamasi (`trust proxy`) va urinishlar chegarasini IP emas, noto'g'ri urinish bo'yicha hisoblash.
- Qozoq, qirg'iz, tojik (rus, ingliz) matnlarini ona tili egasi tekshiradi.
- Admin sahifalari telefon ramkasidan chiqariladi (keng jadvallar).

## Qoidalar (qisqa)

Kodda izoh yozilmaydi; `.env` va parollar git'ga tushmaydi; har tugagan va tekshirilgan ish `main` ga push qilinadi;
qo'llangan migratsiya tahrirlanmaydi; saytdagi hamma matn lug'atda; repo ochiq (public).
