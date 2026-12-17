# 2-bosqich — admin paneli (qolgan qismi)

> Samandar: «qolib ketgan ishlarni bajarsang» (2026-12-17). Holat faylidagi «Keyingi qadamlar» va «Ishga tushirishdan
> oldin» ro'yxatidagi «admin buyurtmani bekor qila olishi kerak» bandi shu reja bilan yopiladi.

**Maqsad:** admin kompyuterdan buyurtmalarni kuzatadi, olinmagan buyurtmani ustaga belgilaydi, kerak bo'lsa bekor
qiladi, xizmat narxlarini o'zgartiradi va parolini unutgan foydalanuvchiga yangi parol beradi.

**Arxitektura:** server — `apps/api/src/admin/` ga uchta servis (`admin-orders`, `admin-services`, `admin-users`) va
controller yo'llari; usta tomoni — `master-orders.service.ts` ga belgilangan buyurtmani qabul / rad qilish. Sayt —
`apps/web/src/admin/` hooklari va `pages/Admin*.tsx` sahifalari; admin sahifalari telefon ramkasidan chiqadi (keng
ekran). Migratsiya kerak emas: `ASSIGNED` holati va `Service` jadvali bazada bor.

## Qarorlar (sukut bo'yicha, Samandar o'zgartirishi mumkin)

1. **Belgilash:** admin faqat `NEW` buyurtmani belgilaydi → `ASSIGNED`. Usta «Mening buyurtmalarim»da ko'radi va
   «Qabul qilaman» (→ `ACCEPTED`) yoki «Rad etaman» (→ `NEW`, usta olib tashlanadi, sabab ixtiyoriy) bosadi. Mijoz
   holat sahifasida «Usta belgilandi» bosqichini ko'radi (tayyor).
2. **Kimga belgilash mumkin:** tasdiqlangan usta, bo'limi buyurtmaga mos, tumani ro'yxatida bor, faol buyurtmalari
   3 tadan kam. Admin shu ro'yxatdan tanlaydi.
3. **15 daqiqa:** `NEW` holatida 15 daqiqadan ko'p turgan buyurtma ro'yxatda «Kutmoqda N daq» belgisi bilan va
   tepada turadi; bosh sahifada soni.
4. **Bekor qilish:** admin `CONFIRMED` va `CANCELLED` dan boshqa har qanday holatdagi buyurtmani sabab bilan bekor
   qiladi (sabab majburiy, 3–300 belgi). Usta band joyi bo'shaydi.
5. **Narxlar:** admin har xizmatning narx turini (`FIXED`, `FROM`, `ON_SITE`), summasini va faolligini o'zgartiradi.
   Eski buyurtmalar narxi o'zgarmaydi (buyurtmada saqlangan).
6. **Parolni tiklash:** admin mijoz yoki ustani telefon yoki ism bo'yicha topadi, «Yangi parol» bosadi — server
   tasodifiy 10 belgili parol yaratadi, bir marta ko'rsatadi, eski sessiyalar chiqib ketadi (`sessionVersion + 1`).
   Admin uni telefonda aytadi. Admin hisobining parolini bu yerda tiklab bo'lmaydi.

## Server vazifalari (TDD, har biri alohida spec)

- `GET /api/admin/orders?status=&waiting=1` — oxirgi 100 ta, kutayotganlar tepada; `waitingMinutes`.
- `GET /api/admin/orders/:id` — to'liq ma'lumot, tarix, mijoz va usta.
- `GET /api/admin/orders/:id/candidates` — belgilash mumkin bo'lgan ustalar (ism, telefon, faol soni).
- `POST /api/admin/orders/:id/assign {masterId}` — atomik (`NEW` va `masterId` bo'sh bo'lsa), voqea yoziladi.
- `POST /api/admin/orders/:id/cancel {reason}`.
- `POST /api/master/orders/:id/accept`, `POST /api/master/orders/:id/decline {reason?}`.
- `GET /api/admin/services`, `PATCH /api/admin/services/:key {priceKind, amount, active}`.
- `GET /api/admin/users?q=` (faqat mijoz va usta, 50 ta), `POST /api/admin/users/:id/password`.
- `GET /api/admin/overview` ga `newOrders` va `waitingOrders`.
- Xatolar o'zbekcha `{code, message}`; yangi xato fayli bo'lsa `apps/web/src/api/errors.test.ts` ro'yxatiga qo'shiladi.

## Sayt vazifalari

- Admin bosh sahifasi: buyurtmalar, kutayotganlar, ustalar, xizmatlar, foydalanuvchilar havolalari.
- `/admin/buyurtmalar` — holat bo'yicha filtr, «Kutmoqda» belgisi; `/admin/buyurtmalar/:id` — tafsilot, «Ustaga
  belgilash» ro'yxati, «Bekor qilish» oynasi (sabab).
- `/admin/xizmatlar` — narxlar jadvali, tahrirlash.
- `/admin/foydalanuvchilar` — qidiruv, «Yangi parol» → parol bir marta ko'rsatiladi, nusxalash tugmasi.
- Usta: `ASSIGNED` buyurtmada «Qabul qilaman» / «Rad etaman».
- 6 til; admin sahifalari telefon ramkasisiz.

## Tekshirish

Server va sayt testlari, `typecheck`, brauzerda admin bilan: belgilash → usta qabul qiladi; bekor qilish; narx
o'zgarib mijoz sahifasida ko'rinadi; parol tiklanib yangi parol bilan kirish.
