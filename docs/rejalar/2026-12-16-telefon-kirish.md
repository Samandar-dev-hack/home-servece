# Telefon va parol bilan kirish (kodsiz) — ish rejasi

> **Holat: tayyor (2026-12-16; server `bff0c4a`, sayt `3f6f1ea`, hujjatlar `9aa16ba`).**

> Sana: 2026-12-16. **Samandar qarori:** email va kod yuborish olib tashlanadi — «oddiy telefon nomer orqali
> qilamiz, buning ishi ko'p ekan» (Resend hisobini ochish, domen). Kirish **telefon + parol**, tasdiqlash kodi yo'q.
> Oldingi rejalar (`2026-12-16-sms-tasdiqlash.md`, `2026-12-16-email-kirish.md`) endi amal qilmaydi; ularning kodi
> git tarixida saqlanadi — kod bilan tasdiqlash ishga tushirishdan oldin qayta ulanishi mumkin.

## Natija

- **Ro'yxatdan o'tish** bir qadam: rol, ism, telefon, parol → hisob darhol ochiladi va kirilgan holda bosh sahifa.
- **Kirish:** telefon + parol.
- **Parolni unutganda:** hozircha admin tiklaydi (2-bosqich, admin paneli). Sayt sahifasi va havolasi olib tashlanadi.
- Saqlanadi: 6 til, tun/kun, telefon ramkasi, kirish urinishlari chegarasi (throttle), parol o'zgarganda eski
  sessiyalarni bekor qilish (`sessionVersion`), xatolar `{code, message}` va tanlangan tilda.

## Server (`apps/api`)

- **Baza:** `User.email` olib tashlanadi; `User.phone` yana `@unique` (majburiy). `EmailCode` jadvali va
  `CodePurpose` enum olib tashlanadi. Yangi migratsiya: ishlab chiqish bazasida takrorlangan telefonlar bo'lsa,
  eng eski hisob qoladi, qolganlari o'chiriladi (faqat lokal baza, serverda ma'lumot yo'q), keyin unique indeks.
  Qo'llangan migratsiyalar tahrirlanmaydi.
- **Yo'llar:** `POST /api/auth/register` `{phone, password, fullName, role}` → 201 `{user}` + sessiya cookie;
  `POST /api/auth/login` `{phone, password}` → 200; `logout`, `me` o'zgarmaydi. `register/start`, `register/verify`,
  `password/start`, `password/reset` olib tashlanadi. Throttler `register` va `login` da.
- **Xato kodlari:** `PHONE_INVALID`, `NAME_INVALID`, `PASSWORD_SHORT`, `PASSWORD_LONG`, `ROLE_INVALID`,
  `PHONE_TAKEN` («Bu raqam ro'yxatdan o'tgan»), `BAD_CREDENTIALS` («Telefon yoki parol noto'g'ri»),
  `UNAUTHENTICATED`, `TOO_MANY_ATTEMPTS`, `FORBIDDEN` va umumiy kodlar qoladi. `EMAIL_*`, `CODE_*` olib tashlanadi.
  Noma'lum telefon va noto'g'ri parol bir xil javob (soxta xesh bilan).
- `src/email/` va email kod xizmati olib tashlanadi; `.env` dan `EMAIL_*`, `RESEND_API_KEY`, `ADMIN_EMAIL`
  kalitlari olib tashlanadi; admin `ADMIN_PHONE` bilan.

## Sayt (`apps/web`)

- Ro'yxatdan o'tish: bitta forma (rol, ism, telefon, parol; tugma `Ro'yxatdan o'tish`) → rol bosh sahifasi.
- Kirish: telefon + parol; «Parolni unutdingizmi?» havolasi va `/parol-tiklash` sahifasi olib tashlanadi.
- `CodeStep`, teskari sanash va kod/email matnlari lug'atlardan olib tashlanadi; xato kodlari ro'yxati server bilan
  bir xil (test buni tekshiradi). Telefon izohi olib tashlanadi (telefon endi asosiy maydon).

## Testlar

Ro'yxatdan o'tish va kirish testlari telefon bilan; `PHONE_TAKEN` (har xil yozilishda ham); kodga oid testlar olib
tashlanadi; qolgan hamma testlar o'tadi.
