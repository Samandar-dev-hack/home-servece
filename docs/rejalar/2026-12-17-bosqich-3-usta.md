# 3-bosqich — usta ekranlari: ish rejasi

> **Holat: tayyor (2026-12-17).** Rejadan farq: voz kechish javobi 204 (bo'sh), usta manzil va mijozni qayta olmaydi.

> Sana: 2026-12-17. Samandar: «Usta ekranlari (3)», «usta o'zi tanlasin», «usta manzilni ko'rib, yaqinmi — shunga
> qarab». Asos: `loyiha-rejasi.md` (2-qarorlar, 5-holatlar, 6-qoidalar). 2-bosqichdan faqat **ustani tasdiqlash**
> shu yerga olindi (usiz usta buyurtma ololmaydi); qolgan admin ishlari 2-bosqichda. Smeta va ish hisobotidagi
> «oldin/keyin» rasmlar — keyingi qadam.

## Natija

Usta: ariza (bo'lim, tumanlar, o'zi haqida, hujjat rasmi) → admin tasdiqlaydi → «Yangi buyurtmalar» (masofa bilan,
yaqini tepada) → «Qabul qilish» (birinchi olgan oladi) → to'liq manzil, mijoz telefoni, Yandex Xarita va yo'l →
«Yo'lga chiqdim» (necha daqiqada) → «Ishni boshladim» → «Tugatdim» (izoh, material summasi). Voz kechish sabab bilan
(yo'lga chiqmaguncha). Mijoz «Tugadi» holatida ishni tasdiqlaydi. Admin kutayotgan ustalarni ko'rib tasdiqlaydi yoki
rad etadi.

## Qoidalar

- Qabul qilishdan oldin usta ko'radi: xizmat, bo'lim, shoshilinchlik, vaqt, narx (`total`), tuman, masofa, tavsif,
  rasmlar. **Ko'rmaydi:** aniq manzil, koordinata, mijoz ismi va telefoni.
- Masofa: usta joylashuvini (ruxsat bersa) `lat/lon` bilan yuboradi, server buyurtma nuqtasigacha to'g'ri chiziqli
  masofani (km, 0,1 aniqlikda) qaytaradi; koordinatasiz buyurtmada masofa `null`. Ro'yxat: shoshilinch tepada, keyin
  masofa bo'yicha (null oxirida), keyin eskisi oldin.
- Ko'rinadigan buyurtmalar: `NEW`, usta bo'limi bilan bir xil, usta tumanlaridan birida, ustaning holati `APPROVED`.
- Olish atomar: `NEW` va `masterId` bo'sh bo'lsagina; aks holda `ORDER_TAKEN`.
- Bir vaqtda ko'pi bilan 3 ta faol buyurtma (`ACCEPTED`/`ON_THE_WAY`/`IN_PROGRESS`) — `MASTER_BUSY`.
- Yandex havolalari (kalitsiz): xarita `https://yandex.uz/maps/?pt=<lon>,<lat>&z=17&l=map`, yo'l
  `https://yandex.uz/maps/?rtext=~<lat>,<lon>&rtt=auto` (boshlanish — ustaning joyi).

## Kelishuv (server ↔ sayt)

Ma'lumotlar: `MasterProfile` ga `categories ServiceCategory[]`, `about String @default("")`, `appliedAt DateTime?`;
yangi `MasterDistrict (masterProfileId, districtId)` (unique juftlik); yangi `MasterDocument (id, masterProfileId,
fileName, mime, size, createdAt)`; `Order` ga `materialsAmount Int?`, `masterNote String?`, `doneAt DateTime?`,
`confirmedAt DateTime?`. Migratsiya `20261217120000_master`, faqat qo'shadi.

Usta (`MASTER` roli; `@Roles('MASTER')`):
- `GET /api/master/profile` → `{ profile: { status, categories, districtIds, about, documents: [{id}], appliedAt } }`.
- `PUT /api/master/profile` `{ categories: ('elektr'|'santexnika')[] (1–2), districtIds: number[] (1–12), about
  (≤500) }` → `{ profile }`. `REJECTED` ustaning arizasi qayta yuborilsa `PENDING` ga qaytadi; `appliedAt` yoziladi.
- `POST /api/master/documents` (rasm, `express.raw`, JPG/PNG/WEBP ≤ 5 MB, ko'pi bilan 3) → 201 `{ document: {id} }`;
  `DELETE /api/master/documents/:id` → 204 (faqat `APPROVED` bo'lmaguncha).
- `GET /api/master/orders/available?lat=&lon=` → `{ orders: AvailableOrder[] }`, `AvailableOrder = { id, serviceKey,
  category, urgent, timeSlot, priceKind, total, districtId, description, photos: [{id}], distanceKm: number|null,
  createdAt }`. Tasdiqlanmagan usta → 403 `MASTER_NOT_APPROVED`.
- `POST /api/master/orders/:id/take` → 200 `{ order: MasterOrder }`; `ORDER_TAKEN` 409, `MASTER_BUSY` 409.
- `GET /api/master/orders` → `{ orders: MasterOrderSummary[] }` (o'ziniki, faollari tepada, keyin yangisi);
  `MasterOrderSummary = { id, serviceKey, category, status, urgent, timeSlot, total, districtId, createdAt }`.
- `GET /api/master/orders/:id` → `{ order: MasterOrder }` (begona → 404). `MasterOrder = MasterOrderSummary & {
  priceKind, baseAmount, surcharge, description, addressText, latitude, longitude, customer: { fullName, phone },
  photos: [{id}], events: [{status, createdAt}], etaMinutes, etaSetAt, materialsAmount, masterNote }`.
- `POST /api/master/orders/:id/on-the-way` `{ etaMinutes: 5–180 }` (`ACCEPTED` → `ON_THE_WAY`);
  `POST …/start` (`ON_THE_WAY` → `IN_PROGRESS`); `POST …/finish` `{ note? (≤500), materialsAmount? (0–100 000 000,
  butun) }` (`IN_PROGRESS` → `DONE_BY_MASTER`, `doneAt`); `POST …/release` `{ reason (3–300) }` (`ACCEPTED` →
  `NEW`, `masterId` bo'shaydi). Noto'g'ri holat → 409 `ORDER_WRONG_STATUS`. Hammasi → `{ order: MasterOrder }`,
  har biri `OrderEvent` yozadi.
- Rasmlar: `GET /api/orders/:id/photos/:photoId` ga ruxsat — egasi, buyurtmani olgan usta, yoki buyurtma `NEW` va unga
  mos tasdiqlangan usta.

Mijoz: `POST /api/orders/:id/confirm` (`DONE_BY_MASTER` → `CONFIRMED`, `confirmedAt`) → `{ order: OrderDetail }`;
`OrderDetail` ga `materialsAmount`, `masterNote`, `canConfirm` qo'shiladi.

Admin (`ADMIN`): `GET /api/admin/masters?status=PENDING|APPROVED|REJECTED` → `{ masters: [{ userId, fullName, phone,
status, categories, districtIds, about, documents: [{id}], appliedAt }] }`; `POST /api/admin/masters/:userId/approve`,
`POST …/reject` → `{ master }`; `GET /api/admin/masters/:userId/documents/:documentId` (rasm).

Yangi xato kodlari (`apps/api/src/master/master.errors.ts`, jadval ko'rinishi `order.errors.ts` dagidek):
`MASTER_NOT_APPROVED` 403 «Arizangiz hali tasdiqlanmagan», `ORDER_TAKEN` 409 «Buyurtmani boshqa usta oldi»,
`MASTER_BUSY` 409 «Avval faol buyurtmalaringizni tugating (ko'pi bilan 3 ta)», `ORDER_WRONG_STATUS` 409 «Buyurtma
holati o'zgargan. Sahifani yangilang», `CATEGORY_INVALID` 400 «Kamida bitta bo'limni tanlang», `DISTRICTS_INVALID`
400 «Kamida bitta tumanni tanlang», `ETA_INVALID` 400 «Necha daqiqada yetib borishingizni tanlang»,
`RELEASE_REASON_REQUIRED` 400 «Voz kechish sababini yozing», `DOCUMENT_LIMIT` 409 «Ko'pi bilan 3 ta hujjat rasmi»,
`MATERIALS_INVALID` 400 «Material summasini to'g'ri yozing».

## Sayt

- `/usta` — holatga qarab: ariza yo'q yoki `REJECTED` → ariza shakli; `PENDING` → «tekshirilmoqda» (arizani ko'rish);
  `APPROVED` → «Yangi buyurtmalar». Pastki menyu: Yangi / Mening buyurtmalarim / Profil.
- `/usta/ariza` — bo'limlar (2 ta katta karta), tumanlar (12 ta chip), o'zi haqida, hujjat rasmlari (1–3).
- Yangi buyurtmalar: joylashuvga ruxsat so'raladi (rad etsa ham ishlaydi, masofasiz); kartalarda shoshilinch
  belgisi, xizmat, tuman, masofa «~3,2 km», vaqt, narx; har 20 soniyada yangilanadi. Kartani ochsa — tavsif,
  rasmlar, «Qabul qilish» (busy → ✓ → mening buyurtmam). `ORDER_TAKEN` bo'lsa xabar va ro'yxat yangilanadi.
- Mening buyurtmam: holat, mijoz ismi va «Qo'ng'iroq», to'liq manzil, «Yandex Xaritada ochish», «Yo'l ko'rsatish»,
  rasmlar, holatga qarab bitta asosiy tugma: «Yo'lga chiqdim» (15/30/45/60 daqiqa chiplari) → «Ishni boshladim» →
  «Tugatdim» (izoh, material summasi); «Voz kechish» (sabab oynasi, faqat `ACCEPTED` da).
- Mijoz holat sahifasi: `DONE_BY_MASTER` da «Ish bajarildi — tasdiqlayman» tugmasi, material va usta izohi.
- `/admin/ustalar` — kutayotgan ustalar kartalari (ism, telefon, bo'limlar, tumanlar, o'zi haqida, hujjat rasmlari),
  «Tasdiqlash» / «Rad etish». Admin bosh sahifasidan havola.
