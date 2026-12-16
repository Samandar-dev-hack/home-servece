# Email bilan kirish va email kod — ish rejasi

> **Amal qilmaydi (2026-12-16):** Samandar qarori bilan telefon + parol, kodsiz — `2026-12-16-telefon-kirish.md`.

> Sana: 2026-12-16. **Samandar qarori:** SMS kod olib tashlanadi; ro'yxatdan o'tish email kod bilan tasdiqlanadi,
> kirish telefon o'rniga **email va parol** bilan bo'ladi. Claude tavsiyasi (telefon + SMS) ko'rib chiqilib,
> rad etildi. Oldingi reja: `2026-12-16-sms-tasdiqlash.md` (endi amal qilmaydi; tarix uchun qoladi).
> **Holat: tayyor (2026-12-16; server `1584111`, `fc63621`, sayt `a81bb1e`).** Ishga tushirishdan oldingi ishlar — `docs/holat.md`.

## Qarorlar

| Mavzu | Qaror | Kim |
|---|---|---|
| Kirish | Email + parol | Samandar |
| Tasdiqlash | Ro'yxatdan o'tishda emailga 6 xonali kod | Samandar |
| Parolni tiklash | Emailga kod | Claude (SMS o'rnida) |
| Telefon raqam | Qoladi — majburiy aloqa maydoni (usta mijozga qo'ng'iroq qiladi), lekin tasdiqlanmaydi, kirish uchun ishlatilmaydi, takrorlanishi mumkin | Claude |
| Email xizmati | Ishlab chiqishda — kod server oynasida (`EMAIL_PROVIDER=console`); keyin **Resend** (HTTP API, oyiga 3000 xat bepul, paket kerak emas) — `EMAIL_PROVIDER=resend` | Claude, Samandar o'zgartirishi mumkin |
| Bazadagi eski hisoblar | Ishlab chiqish bazasidagi sinov hisoblari o'chiriladi (`email` yo'q); admin `.env` dagi `ADMIN_EMAIL` bilan qayta yaratiladi | Claude |

## Qoidalar (SMS kodnikidan o'zgarmaydi)

6 raqamli tasodifiy kod, bazada faqat kalitli xeshi; 5 daqiqa amal qiladi; bitta kodga 5 urinish; qayta yuborish
60 soniyadan keyin; bitta emailga 10 daqiqada 3 ta, 24 soatda 10 ta xat; 24 soatda 15 ta noto'g'ri urinish;
butun sayt bo'yicha kunlik xat byudjeti (`EMAIL_DAILY_BUDGET`, standart 500); ro'yxatdan o'tish uni boshlagan
brauzerga bog'langan (`hs_reg` cookie); parol tiklash so'rovi email ro'yxatda bor-yo'qligini oshkor qilmaydi;
parol o'zgarganda eski sessiyalar o'chadi.

Email: kichik harfga keltiriladi, bo'shliqlar olib tashlanadi, oddiy shakl tekshiruvi (`x@y.z`), uzunligi ≤ 254.

Xat: mavzu `Home Service tasdiqlash kodi`, matn `Tasdiqlash kodingiz: {code}. Kod 5 daqiqa amal qiladi. Kodni hech
kimga aytmang.` (o'zbekcha; keyin foydalanuvchi tilida).

## Server (`apps/api`)

- **Baza:** `User.email String @unique` (majburiy); `User.phone` — `@unique` olib tashlanadi, majburiy qoladi.
  `PhoneCode` → `EmailCode` (`email` maydoni bilan, qolgani o'sha). `phone` pending ma'lumotga qo'shiladi.
  Migratsiya ishlab chiqish bazasidagi eski foydalanuvchilarni o'chiradi (ularda email yo'q) — faqat shu loyihaning
  lokal bazasi, serverda hali ma'lumot yo'q.
- **Yuboruvchi:** `SmsSender` → `EmailSender` (`send(to, subject, text)`): `ConsoleEmailSender` (productionda rad),
  `ResendEmailSender` (`POST https://api.resend.com/emails`, `Authorization: Bearer RESEND_API_KEY`,
  `from: EMAIL_FROM`). `.env` kalitlari: `EMAIL_PROVIDER`, `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_DAILY_BUDGET`.
  Eskiz kodi va `SMS_*` kalitlari olib tashlanadi.
- **Yo'llar:** `register/start` `{email, phone, password, fullName, role}`; `register/verify` `{email, code}`;
  `login` `{email, password}`; `password/start` `{email}`; `password/reset` `{email, code, password}`.
- **Xato kodlari:** yangi `EMAIL_INVALID` («Email noto'g'ri. Namuna: ism@gmail.com»), `EMAIL_TAKEN`
  («Bu email ro'yxatdan o'tgan»), `BAD_CREDENTIALS` matni «Email yoki parol noto'g'ri»; `SMS_LIMIT` →
  `EMAIL_LIMIT` («Juda ko'p xat so'raldi. 10 daqiqadan keyin urinib ko'ring»), `SMS_DAILY_LIMIT` →
  `EMAIL_DAILY_LIMIT` («Bugun bu emailga juda ko'p xat yuborildi. Ertaga qayta urinib ko'ring»), `SMS_FAILED` →
  `EMAIL_FAILED` («Xat yuborib bo'lmadi. Birozdan keyin qayta urinib ko'ring»), `SMS_UNAVAILABLE` →
  `EMAIL_UNAVAILABLE` («Xat xizmati vaqtincha ishlamayapti. Keyinroq urinib ko'ring»). `PHONE_TAKEN` olib tashlanadi;
  `PHONE_INVALID` aloqa maydoni uchun qoladi.
- **Admin:** `ensureAdmin` va `seed:admin` `ADMIN_EMAIL` bilan; `ADMIN_PHONE` aloqa raqami sifatida qoladi.

## Sayt (`apps/web`)

- Ro'yxatdan o'tish 1-qadam: rol, ism, **email** (`type="email"`, `autoComplete="email"`), telefon (aloqa uchun,
  izoh `Usta siz bilan shu raqam orqali bog'lanadi`), parol → `Kod yuborish`. 2-qadam: `{email} manziliga kod
  yuborildi`, maydon `Email kod`, qolgani SMS ekranidagidek (teskari sanash, qayta yuborish, «Emailni o'zgartirish»).
- Kirish: email + parol. Parolni tiklash: email → kod + yangi parol.
- Hamma yangi va o'zgargan matnlar 6 tilda; SMS so'zi qolmaydi.

## Testlar

SMS testlari email testlariga aylantiriladi (hamma chegaralar, bog'lash, enumeratsiya yo'qligi, sessiya bekor
bo'lishi); email normallashtirish; telefon takrorlanishi mumkinligi; Resend yuboruvchi soxta `fetch` bilan; sayt
oqimlari.
