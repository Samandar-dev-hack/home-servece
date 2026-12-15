# 0-bosqich (asos) — natija

> Sana: 2026-12-15. Reja: `2026-12-15-bosqich-0-asos.md`. Oxirgi commit: `a552115`.
> Har vazifa alohida tekshirildi, oxirida butun bosqich umumiy tekshiruvdan o'tdi va topilganlar tuzatildi.

## Nima tayyor

- Mijoz va usta telefon va parol bilan ro'yxatdan o'tadi va kiradi; admin alohida buyruq bilan yaratiladi.
- Har rol faqat o'z sahifasini ko'radi: `/mijoz`, `/usta`, `/admin`.
- Mijoz sahifasida ikki bo'lim: **Elektrik** va **Santexnik**, har birida xizmatlar ro'yxati
  (Samandar qarori, 2026-12-15 — santexnika birinchi versiyaga o'tdi). Buyurtma berish hali yo'q (1-bosqich).
- Usta sahifasi tekshiruv holatini ko'rsatadi; admin sahifasi mijoz, usta va tasdiq kutayotgan ustalar sonini.
- Testlar: server 68, sayt 33 — hammasi o'tadi. Telefon kengligida (360 px) brauzerda tekshirilgan.

## Ish davomida qabul qilingan qarorlar (Claude)

Har biri qayta ko'rib chiqilishi mumkin; qavs ichida — noto'g'ri bo'lsa nimaga tushadi.

1. Ish `main` tarmog'ida, har vazifa tekshiruvdan o'tgach push qilindi (tarixni qayta yozish kerak bo'ladi).
2. Baza: tizimdagi Postgres bosh parolni talab qilgani uchun loyihaga alohida nusxa ochildi — `D:\home-service-db`,
   port 5433; `pnpm db:start` / `db:stop` / `db:status` (kompyuter qayta yonganda `db:start` kerak; `dev:api` o'zi
   bajaradi).
3. Jest sozlamasi `.cjs` faylda; `.env` fayllar Node'ning o'z vositasi bilan o'qiladi, `dotenv` yo'q.
4. Ro'yxatdan o'tishdagi rol tanlovi guruhining yashirin nomi: «Kim sifatida ro'yxatdan o'tasiz?».
5. Chiqishda foydalanuvchidan boshqa saqlangan ma'lumot o'chiriladi — keyingi odam eski raqamlarni ko'rmaydi.
6. Server bir lahza javob bermasa, kirish sahifasi o'rniga xato va «Qayta urinish» tugmasi chiqadi.
7. Yangi xato matnlari: «So'rov noto'g'ri tuzilgan. Sahifani yangilab, qayta urinib ko'ring» va
   «Yuborilgan ma'lumot juda katta» (so'zlarini o'zgartirsa bo'ladi).
8. `+` bilan boshlangan raqamdan faqat `+998…` qabul qilinadi; chet el raqami rad etiladi.
9. Ko'k kartadagi o'chiq tugma: shaffof oq fon va oq matn (kontrast 4,66 : 1).
10. Elektrik va Santexnik xizmatlari ro'yxati va kartalardagi qisqa matnlar Claude tomonidan tuzildi va Samandar
    qoralamada tasdiqladi. Ro'yxat hozircha saytning o'zida turadi; 1-bosqichda bazaga ko'chadi.

## Keyingi bosqichlarga qoldirilgan izohlar

**1-bosqich (mijoz buyurtmasi):**
- Xato `code` bo'yicha lug'atdan matn olish (ikkinchi til uchun poydevor).
- Sessiya tugaganda (401) hamma sahifalar uchun bitta qayta kirish yo'li.
- Formalarda xato matni maydon ostida, so'rov ketayotganda «kutilmoqda» belgisi.
- Telefonda `100dvh`, saytni telefonga o'rnatish.
- Tanlangan xizmat qatorining ko'rinadigan «tanlangan» holati; karta nomlari orasida aniq bo'shliq.

**2–3-bosqich (admin va usta):**
- Usta va admin sahifalariga sarlavha (`h1`); usta holatlarining hammasiga test.
- Admin parolni tiklaganda eski sessiyalarni bekor qilish.
- Usta turlari: elektrik va santexnik.

**5-bosqich (serverga chiqarish) — majburiy:**
- Kirish urinishlarini cheklash IP bo'yicha emas, noto'g'ri urinishlar va telefon bo'yicha; proksi sozlamasi.
- Sozlamalarni ishga tushishda tekshirish (`THROTTLE_LIMIT`, `BCRYPT_COST`).
- Server uchun alohida build sozlamasi; `prisma generate` production o'rnatishda.

## Bazada qolgan sinov hisoblari (faqat shu kompyuterda)

`+998900001234`, `+998905550011`, `+998935550022`, `+998903333333` — sinov paytida yaratilgan. Demo hisoblar
(`+998901111111` mijoz, `+998902222222` usta) va admin kirish ma'lumotlari
`C:\Users\Админ\Desktop\home-service-demo-hisoblar.txt` faylida (git'ga tushmaydi).
