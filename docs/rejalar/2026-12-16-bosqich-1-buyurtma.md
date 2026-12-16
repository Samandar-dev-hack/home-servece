# 1-bosqich — mijoz buyurtmasi: ish rejasi

> **Holat: tayyor (2026-12-16).** Rejadan farqlar: «Manzilni saqlash» belgilangan, lekin 10 ta manzil to'lgan bo'lsa,
> buyurtma baribir yaratiladi, manzil saqlanmaydi; yangi kod `PHOTO_LOCKED` (rasm faqat `NEW` buyurtmaga).

> Sana: 2026-12-16. Samandar: «qolgan ishlarni bajarsang» — 1-bosqich boshlandi. Asos: `yol-xaritasi.md` 5-bo'lim,
> `loyiha-rejasi.md` (holatlar, qoidalar, shoshilinch +30%, ko'rik 50 000, kafolat 30 kun), chizmalar
> `dizayn/buyurtma-holati.html`, `dizayn/1-bosqich-goyalar.html`. Ish vaqti hali hal bo'lmagan — bu bosqichga
> ta'sir qilmaydi (2-bosqich, admin sozlamasi).

## Natija

Mijoz: bo'lim → xizmat (narxi bilan) → muammo va rasm → manzil va vaqt → jami summa → «Buyurtma berish». Keyin
«Buyurtmalarim» ro'yxati va holat sahifasi (tarix, usta kelish vaqti, bekor qilish sabab bilan). Profil va saqlangan
manzillar. Bosh sahifada ishonch qatori, «Qanday ishlaydi», shoshilinch chaqiruv. Sayt telefonga o'rnatiladi.

## Umumiy qoidalar

- Kodda izoh yo'q. Hamma yangi matn 6 tilda (`uz`, `kk`, `ky`, `tg`, `ru`, `en`); server xatolari `{code, message}`
  (o'zbekcha), saytdagi `errorCodes` ro'yxati server kodlari bilan bir xil.
- Qo'llangan migratsiyalar tahrirlanmaydi; yangi migratsiya `prisma migrate dev --create-only` bilan, nomi
  `20261216180000_orders` kabi.
- Yangi paket qo'shilmaydi. Rasm yuklash `express.raw` bilan (multer kerak emas).
- Narxni faqat server hisoblaydi; sayt ko'rsatadi.
- Har vazifa: avval test, keyin kod; `pnpm --filter api test`, `pnpm --filter web test`, `typecheck` o'tadi.

## Ma'lumotlar (Prisma)

- `District` — `id`, `slug` (unique), `city` (`toshkent`), `sortOrder`. Migratsiya Toshkentning 12 tumanini qo'shadi:
  bektemir, chilonzor, mirobod, mirzo-ulugbek, olmazor, sergeli, shayxontohur, uchtepa, yakkasaroy, yangihayot,
  yashnobod, yunusobod. Nomlari saytdagi lug'atda (`districts.<slug>`).
- `Service` — `key` (unique, hozirgi `elektrSocket`…), `category` (`elektr` | `santexnika`), `priceKind`
  (`FIXED` | `FROM` | `ON_SITE`), `amount` (so'm, `ON_SITE` da null), `sortOrder`, `active`. Migratsiya hozirgi 12 xizmat
  va narxlarni qo'shadi (holat.md dagi narxlar).
- `Address` — `id`, `userId`, `districtId`, `street` (2–120), `apartment` (≤20, ixtiyoriy), `landmark` (≤120,
  ixtiyoriy), `createdAt`. Mijozda ko'pi bilan 10 ta.
- `Order` — `id`, `customerId`, `serviceKey`, `description` (≤1000), `urgent`, `timeSlot` (`ASAP` | `TODAY` |
  `TOMORROW`), `priceKind`, `baseAmount`, `surcharge`, `total` (hammasi so'm, yaratilganda yoziladi), `districtId`,
  `addressText` (yaratilgan paytdagi nusxa), `status` (`NEW`, `ASSIGNED`, `ACCEPTED`, `ON_THE_WAY`, `IN_PROGRESS`,
  `DONE_BY_MASTER`, `CONFIRMED`, `CANCELLED`), `masterId` (ixtiyoriy), `etaMinutes`, `etaSetAt`, `cancelReason`,
  `clientKey` (mijoz + kalit unique — ikki marta bosish ikkita buyurtma yaratmaydi), `createdAt`.
- `OrderEvent` — `orderId`, `status`, `actorId`, `note`, `createdAt` (har holat o'zgarishi).
- `OrderPhoto` — `orderId`, `fileName`, `mime`, `size`, `createdAt`; fayl `UPLOAD_DIR` (standart `apps/api/uploads`).

## Narx

`ON_SITE` → ko'rik 50 000. Shoshilinch → ustama = asos × 30%, 1 000 ga yaxlitlanadi. `total = baseAmount + surcharge`.
`FROM` da summa «…dan» deb ko'rsatiladi. Material hech qachon kirmaydi.

### Task 1: Server — katalog va tumanlar

Migratsiya (yuqoridagi `District`, `Service` va ma'lumotlari). `GET /api/catalog` → `{ services: [{ key, category,
priceKind, amount }] }` (faqat `active`, `sortOrder` bo'yicha), `GET /api/districts` → `{ districts: [{ id, slug }] }`.
Ikkalasi kirishsiz ochiq. Testlar: 12 xizmat va narxlar, 12 tuman, tartib.

### Task 2: Server — manzillar

`GET/POST /api/addresses`, `DELETE /api/addresses/:id` — faqat `CUSTOMER`. Kodlar: `DISTRICT_INVALID`,
`ADDRESS_INVALID`, `ADDRESS_LIMIT` (10 dan ko'p), `NOT_FOUND` (boshqaning manzili ham `NOT_FOUND`). Testlar:
yaratish, ro'yxat (faqat o'ziniki), o'chirish, chegara, usta/admin `FORBIDDEN`.

### Task 3: Server — buyurtma yaratish, ro'yxat, ko'rish, bekor qilish

`POST /api/orders` `{ serviceKey, description, urgent, timeSlot, addressId | address{districtId, street, apartment,
landmark, save}, clientKey }` → 201 `{ order }`. `description`: `ON_SITE` da kamida 10 belgi (`DESCRIPTION_REQUIRED`),
hammasida ≤1000 (`DESCRIPTION_LONG`). Shoshilinch bo'lsa `timeSlot` majburan `ASAP`. Bir xil `clientKey` → o'sha
buyurtma, 200. `GET /api/orders` (o'ziniki, yangisi tepada), `GET /api/orders/:id` (begona → `NOT_FOUND`; javobda
tarix, rasmlar ro'yxati, usta ismi; usta telefoni faqat `ACCEPTED` va keyin). `POST /api/orders/:id/cancel`
`{ reason }` (3–300 belgi, `CANCEL_REASON_REQUIRED`) faqat `NEW`, `ASSIGNED`, `ACCEPTED` da, aks holda
`ORDER_CANNOT_CANCEL`. Yaratish va bekor qilish `OrderEvent` yozadi. Kodlar: `SERVICE_INVALID`, `TIME_INVALID`.
Testlar: narx (oddiy, `FROM`, `ON_SITE`, shoshilinch +30%), manzilni saqlash, idempotentlik, egalik, bekor qilish
qoidalari, `resetDb` yangi jadvallarni ham tozalaydi.

### Task 4: Server — buyurtma rasmlari

`POST /api/orders/:id/photos` — tana: rasmning o'zi (`Content-Type: image/jpeg|png|webp`, ≤ 5 MB, `express.raw`
faqat shu yo'lda), mazmuni sarlavha bilan tekshiriladi (JPEG/PNG/WEBP imzosi). Buyurtmada ko'pi bilan 3 ta
(`PHOTO_LIMIT`), noto'g'ri tur `PHOTO_INVALID`, katta `PAYLOAD_TOO_LARGE`, faqat `NEW` holatda. Fayl nomi tasodifiy.
`GET /api/orders/:id/photos/:photoId` — faqat egasi; `Content-Type` saqlangan turi, `Cache-Control: private`.
Testlar: yuklash, chegara, tur, begona `NOT_FOUND`, fayl diskka tushadi (test `UPLOAD_DIR` vaqtinchalik papka).

### Task 5: Sayt — katalog serverdan, bosh sahifa g'oyalari, pastki menyu

`useCatalog`, `useDistricts` (TanStack Query). Bo'lim sahifasi narxlarni serverdan oladi (statik narxlar
olib tashlanadi; `categories.ts` faqat tuzilma va ikonka uchun). Bosh sahifa: ishonch qatori (3 yozuv, birin-ketin
chiqadi), qizil «Shoshilinch chaqiruv» (halqa animatsiyasi) → `/mijoz/shoshilinch` (bo'limni tanlash) →
`/mijoz/xizmat/:slug?shoshilinch=1` (yuqorida «+30%» bannerli, narxlar ustama bilan), «Qanday ishlaydi» 3 qadam
(navbat bilan yonadi). Mijoz sahifalarida pastda menyu: Bosh sahifa / Buyurtmalar / Profil. Harakatni kamaytirishda
animatsiyasiz.

### Task 6: Sayt — buyurtma berish (3 qadam)

Bo'limda xizmat bosilganda `/mijoz/buyurtma?xizmat=<key>[&shoshilinch=1]`. Qadam ko'rsatkichi (1/3 xizmat tanlangan,
2 muammo, 3 manzil va vaqt). 2-qadam: tavsif (`ON_SITE` da majburiy, yozilgach sariq «Usta kelib ko'radi — 50 000
so'm…» kartasi chiqadi), 1–3 rasm (oldindan ko'rish, o'chirish; 5 MB va tur saytda ham tekshiriladi), elektrikda
«avtomatni o'chiring» ogohlantirishi, «Shoshilinch (+30%)» almashtirgichi. 3-qadam: saqlangan manzillar yoki yangi
manzil (tuman tanlash, ko'cha/uy, xonadon, mo'ljal, «Manzilni saqlash»), vaqt: Tezroq / Bugun / Ertaga
(shoshilinchda faqat Tezroq), jami: asos + ustama = jami, «Material alohida». «Buyurtma berish» → buyurtma, keyin
rasmlar yuklanadi → holat sahifasi. `clientKey` sahifa ochilganda yaratiladi. Kiritilgan ma'lumot qadamlar orasida
yo'qolmaydi; internet uzilsa xato va qayta urinish.

### Task 7: Sayt — buyurtmalarim, holat sahifasi, profil

`/mijoz/buyurtmalar` — kartalar (xizmat, holat belgisi, sana, jami), bo'sh holat taklifi. `/mijoz/buyurtmalar/:id` —
holatlar zanjiri (tugagan yashil, hozirgi ko'k), `ON_THE_WAY` da «~N daqiqa» kartasi (`etaSetAt` dan qolgan vaqt,
yo'lak va mashina), usta kartasi (ism; telefon bo'lsa qo'ng'iroq tugmasi), narx tafsiloti, manzil, rasmlar, «Bekor
qilish» (sabab oynasi; ruxsat bo'lmasa tugma yo'q, yo'l-yo'riq matni). Har 20 soniyada yangilanadi.
`/mijoz/profil` — ism, telefon, manzillar ro'yxati (o'chirish), yangi manzil qo'shish, «Chiqish».

### Task 8: Sayt — telefonga o'rnatish

`manifest.webmanifest` (nomi, `start_url: /`, `display: standalone`, ranglar), 192/512 PNG belgilar (logo),
`apple-touch-icon`, `theme-color`. Service worker yo'q (keshdagi eski sayt xavfi).

## Demo

`apps/api/prisma/seed-demo.ts` emas — demo buyurtma holatlari faqat lokal skript bilan (repo'ga kirmaydi), chunki
usta va admin ekranlari 2–3-bosqichda.
