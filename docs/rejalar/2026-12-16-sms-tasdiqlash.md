# Telefon raqamni SMS kod bilan tasdiqlash — ish rejasi

> **Amal qilmaydi (2026-12-16):** Samandar qarori bilan SMS o'rniga email kod — `2026-12-16-email-kirish.md`.

> Samandar tasdiqladi; SMS xizmati — **Eskiz.uz** (Samandar qarori). Eskiz hisobi va kaliti Samandar tomonidan ochiladi;
> ungacha kod faqat kompyuterdagi server oynasida ko'rinadi (sinov uchun).
> **Holat: tayyor (2026-12-16, `d24f99c`).** Tekshiruvdan keyin qo'shilgan: ro'yxatdan o'tish uni boshlagan
> brauzerga bog'langan (`hs_reg` cookie); kunlik chegaralar — bitta raqamga 24 soatda 10 SMS (`SMS_DAILY_LIMIT`), 15 ta
> noto'g'ri urinish, butun sayt bo'yicha `SMS_DAILY_BUDGET` (standart 500, `SMS_UNAVAILABLE`).
> **Ishga tushirishdan oldin:** Eskiz bilan haqiqiy SMS sinovi; bitta raqamni 15 ta noto'g'ri urinish bilan 24 soatga
> bloklash va umumiy SMS byudjetini tugatish mumkinligiga qarshi qo'shimcha himoya (masalan, «robot emasman» tekshiruvi);
> `register/start` raqam ro'yxatda borligini aytadi (`PHONE_TAKEN`) — Samandar qarori kutilmoqda.

## Maqsad

Hech kim birovning raqamiga hisob ocha olmaydi: ro'yxatdan o'tishda telefonga 6 xonali kod keladi, kod to'g'ri
kiritilgandagina hisob ochiladi. Parolni unutganda ham shu kod bilan yangi parol qo'yiladi. Kirish (login) o'zgarmaydi.

## Qoidalar

- Kod: 6 raqam, tasodifiy (`crypto.randomInt`), bazada faqat xeshi (`sha256` + `JWT_SECRET` bilan HMAC) saqlanadi.
- Amal qilish muddati **5 daqiqa**; bitta kod uchun **5 ta** noto'g'ri urinish, keyin kod bekor bo'ladi.
- Qayta yuborish: oldingisidan **60 soniya** keyin; bitta raqamga **10 daqiqada 3 ta** SMS dan ko'p emas.
- Kod bir marta ishlatiladi; yangi kod yuborilsa, eskisi bekor.
- Parolni tiklash so'rovi raqam ro'yxatda bor-yo'qligini oshkor qilmaydi: javob har doim bir xil.
- Parol o'zgarganda o'sha foydalanuvchining eski sessiyalari (boshqa telefonlardagi cookie'lar) ishlamay qoladi.
- SMS matni (bitta, o'zbekcha, Eskiz'da tasdiqlatiladi): `Home Service tasdiqlash kodi: {code}. Kodni hech kimga aytmang.`

## Server (`apps/api`)

**Baza:** yangi model `PhoneCode` — `id`, `phone`, `purpose` (`REGISTER` | `RESET_PASSWORD`), `codeHash`,
`expiresAt`, `attempts` (0 dan), `consumedAt?`, `createdAt`, hamda ro'yxatdan o'tish uchun kutib turgan ma'lumot:
`fullName?`, `role?`, `passwordHash?`. `User` ga `sessionVersion Int @default(0)` qo'shiladi; JWT ichida `sv` bor,
`AuthGuard` uni bazadagi bilan solishtiradi (mos kelmasa `UNAUTHENTICATED`). Yangi migratsiya.

**SMS yuboruvchi:** `SmsSender` interfeysi (`send(phone: string, text: string): Promise<void>`), ikki xil:
- `ConsoleSmsSender` — server oynasiga `SMS → +998… : <matn>` yozadi. `NODE_ENV=production` da ishga tushmaydi.
- `EskizSmsSender` — `https://notify.eskiz.uz/api`: `POST /auth/login` (email, parol) → token (keshlanadi,
  401 da bir marta qayta oladi), `POST /message/sms/send` (`mobile_phone` = `998XXXXXXXXX`, `message`, `from`).
  Xato bo'lsa — `SMS_FAILED`.
- Tanlov `.env` dan: `SMS_PROVIDER=console|eskiz`, `ESKIZ_EMAIL`, `ESKIZ_PASSWORD`, `ESKIZ_FROM` (standart `4546`).
  `.env.example` ga kalit nomlari qo'shiladi (qiymatsiz). Testlarda tarmoqqa hech qachon chiqilmaydi.

**Yo'llar:**

| Yo'l | Tana | Javob |
|---|---|---|
| `POST /api/auth/register/start` | `{phone, password, fullName, role}` | 202 `{ expiresIn: 300, resendIn: 60 }` |
| `POST /api/auth/register/verify` | `{phone, code}` | 201 `{user}` + sessiya cookie |
| `POST /api/auth/password/start` | `{phone}` | 202 `{ expiresIn: 300, resendIn: 60 }` (raqam bo'lmasa ham) |
| `POST /api/auth/password/reset` | `{phone, code, password}` | 200 `{user}` + sessiya cookie |

Eski `POST /api/auth/register` olib tashlanadi (SMS'siz hisob ochish yo'li qolmasin); `register/start` uning
tekshiruvlari va xato kodlarini ishlatadi (`PHONE_INVALID`, `NAME_INVALID`, `PASSWORD_SHORT`, `PASSWORD_LONG`,
`ROLE_INVALID`, `PHONE_TAKEN`). Throttler `start` va `verify`/`reset` yo'llarida ham ishlaydi.

**Yangi xato kodlari:**

| Holat | Status | `code` | `message` |
|---|---|---|---|
| Kod noto'g'ri | 400 | `CODE_INVALID` | `Kod noto'g'ri` |
| Kod muddati o'tgan yoki yo'q | 400 | `CODE_EXPIRED` | `Kod muddati tugadi. Yangi kod so'rang` |
| 5 ta noto'g'ri urinish | 429 | `CODE_ATTEMPTS` | `Urinishlar tugadi. Yangi kod so'rang` |
| 60 soniya o'tmagan | 429 | `CODE_RESEND_WAIT` | `Yangi kodni biroz keyin so'rang` (+ `retryIn` soniyalar) |
| 10 daqiqada 3 tadan ko'p | 429 | `SMS_LIMIT` | `SMS juda ko'p so'raldi. 10 daqiqadan keyin urinib ko'ring` |
| SMS yuborilmadi | 502 | `SMS_FAILED` | `SMS yuborib bo'lmadi. Birozdan keyin qayta urinib ko'ring` |

## Sayt (`apps/web`)

**Ro'yxatdan o'tish** (`/royxatdan-otish`), ikki qadam bir sahifada:
1. Hozirgi forma; tugma `Kod yuborish` → `register/start`.
2. Sarlavha `Kodni kiriting`, matn `{raqam} raqamiga SMS yuborildi`; bitta maydon (`inputMode="numeric"`,
   `autoComplete="one-time-code"`, 6 raqam, raqamdan boshqa belgi kiritilmaydi), tugma `Tasdiqlash`;
   `Qayta yuborish` tugmasi 60 soniyalik teskari sanash bilan (`Qayta yuborish — 0:59`); havola `Raqamni o'zgartirish`
   (1-qadamga qaytaradi, kiritilgan ma'lumot saqlanadi). Muvaffaqiyatda — rolga qarab bosh sahifa.

**Parolni tiklash** (`/parol-tiklash`; kirish sahifasida havola `Parolni unutdingizmi?`):
1. Telefon → `Kod yuborish`.
2. Kod + yangi parol → `Parolni saqlash` → kirilgan holda bosh sahifa.

Hamma yangi matnlar va xato kodlari 6 tilning lug'atlarida; ekranlar 360 px da sig'adi, tugmalar ≥ 44 px.

## Testlar

- Server: start → kod (console yuboruvchi o'rnida soxta yuboruvchi kodni ushlaydi) → verify → foydalanuvchi va
  cookie; noto'g'ri kod `CODE_INVALID`, 5 urinishdan keyin `CODE_ATTEMPTS`, muddat o'tgach `CODE_EXPIRED`,
  60 soniya ichida qayta `CODE_RESEND_WAIT`, 4-SMS `SMS_LIMIT`, eski kod yangisidan keyin ishlamaydi, kod bazada
  ochiq turmaydi, eski `/api/auth/register` yo'q (404); parol tiklash — mavjud bo'lmagan raqamga ham bir xil javob,
  tiklangandan keyin eski cookie ishlamaydi, yangi parol bilan kirish ishlaydi; Eskiz yuboruvchi — `fetch` soxtalashtirib,
  login va yuborish so'rovlari to'g'ri, token 401 da yangilanadi; productionda console yuboruvchi rad etiladi.
- Sayt: ikki qadamli ro'yxatdan o'tish, teskari sanash, raqamni o'zgartirish, kod xatolari tanlangan tilda,
  parolni tiklash oqimi.
