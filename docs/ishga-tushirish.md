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
2. `.env.example` faylidan nusxa olib, `apps/api/.env` faylini yarating va to'ldiring. Kalitlar: `DATABASE_URL`, `JWT_SECRET`, `PORT`, `BCRYPT_COST`, `THROTTLE_LIMIT`, `ADMIN_PHONE`, `ADMIN_PASSWORD`, `ADMIN_NAME`. Qiymatlar git'ga tushmaydi.
3. Bazani ishga tushiring: `pnpm db:start`
4. Jadvallarni yarating: `pnpm --filter api exec prisma migrate deploy`
5. Adminni yarating (`ADMIN_PHONE`, `ADMIN_PASSWORD`, `ADMIN_NAME` qiymatlari `.env` dan olinadi): `pnpm --filter api seed:admin`

## Har kuni

Ikkita alohida oynada:

- `pnpm dev:api`: API, `http://localhost:4020/api/health`
- `pnpm dev:web`: sayt, `http://localhost:5190`

Sayt `/api` so'rovlarini API ga o'zi yo'naltiradi.

## Testlar

- Hammasi: `pnpm test`
- Faqat sayt: `pnpm --filter web test`
- Faqat API: `pnpm --filter api test`
- Tur tekshiruvi: `pnpm typecheck`
