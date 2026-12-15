# Olti til va tun/kun ko'rinishi — ish rejasi

> Sana: 2026-12-15. Samandar qoralamani ko'rib tasdiqladi; beshinchi til — rus tili, oltinchisi — ingliz tili
> (Samandar qarori). Ingliz tili bayrog'i — Buyuk Britaniya (Claude tanlovi, o'zgartirsa bo'ladi).
> Faqat sayt (`apps/web`); serverga o'zgarish yo'q.
> **Holat: tayyor (2026-12-15, `c45a439`).** Farqlar: tunda havolalar uchun `brand-ink` (`#6690FF`) tokeni qo'shildi,
> chunki `#1A56FF` tungi fonda matn sifatida 3,4 : 1; sarlavhadagi «Home Service» yozuvi joy yetmagani uchun faqat
> ekran o'quvchiga qoldirildi (logo ko'rinadi). Ochiq: ona tili egasi tekshiruvi; «расиши кӯтоҳ» (tojikcha) shubhali.

## Maqsad

Foydalanuvchi (mijoz, usta, admin va kirmagan mehmon) saytni o'ziga moslaydi:
1. **Til** — 6 til, har biri o'z davlat bayrog'i bilan; tanlov darhol butun saytni o'zgartiradi.
2. **Tun/kun** — kunduzgi (hozirgi och) va tungi (to'q) ko'rinish.
Ikkala tanlov shu brauzerda saqlanadi.

## Tillar

| Kod (`html lang`) | Ro'yxatdagi nomi | Tugmadagi qisqa nomi | Bayroq | Yozuv |
|---|---|---|---|---|
| `uz` (standart) | O'zbekcha | O'z | O'zbekiston | lotin |
| `kk` | Қазақша | Қаз | Qozog'iston | kirill |
| `ky` | Кыргызча | Кыр | Qirg'iziston | kirill |
| `tg` | Тоҷикӣ | Тоҷ | Tojikiston | kirill |
| `ru` | Русский | Рус | Rossiya | kirill |
| `en` | English | Eng | Buyuk Britaniya | lotin |

- Lug'atlar: `apps/web/src/i18n/{uz,kk,ky,tg,ru,en}.ts`, har biri `Dictionary` turida (`uz.ts` dan olinadi). Kalit
  yetishmasa — typecheck xatosi.
- Tarjimalar tabiiy, qisqa, shu tilda gaplashadigan odam yozgandek; ma'nosi o'zbekchasi bilan bir xil. Ism-sharif,
  telefon raqam, «Home Service» tarjima qilinmaydi. Qozoq, qirg'iz, tojik matnlarini ishga tushirishdan oldin shu
  tilni biladigan odam ko'rib chiqadi (yo'l xaritasidagi 5-bosqich ishiga qo'shiladi).
- Bayroqlar — sayt ichidagi oddiylashtirilgan SVG (tashqi so'rovsiz), ranglari rasmiy, tanib bo'ladigan darajada:
  O'zbekiston (ko'k–oq–yashil, qizil chiziqlar, oy va yulduzlar), Qozog'iston (havorang, quyosh va burgut),
  Qirg'iziston (qizil, sariq quyosh), Tojikiston (qizil–oq–yashil, toj), Rossiya (oq–ko'k–qizil),
  Buyuk Britaniya (ko'k fonda qizil va oq xochlar). Bayroq — bezak
  (`aria-hidden`), nomi matnda.

## Til tugmasi

- Joyi: ichki sahifalarning sarlavhasida (`AppHeader`, «Chiqish» yonida) va kirish / ro'yxatdan o'tish sahifalarining
  tepasida.
- Ko'rinishi: bayroq + qisqa nom + pastga strelka; balandligi kamida 44 px. Ekran o'quvchi uchun nomi:
  `Til: O'zbekcha` (joriy tilda: «Til», «Тіл», «Тил», «Забон», «Язык», «Language»).
- Bosilganda ro'yxat ochiladi: 6 qator, har birida bayroq va to'liq nom, joriy til belgilangan (`aria-current`).
  Tanlansa — til almashadi, ro'yxat yopiladi, fokus tugmaga qaytadi. `Escape` va tashqariga bosish ham yopadi.
  360 px da ekrandan chiqib ketmaydi.
- Tanlov `localStorage` da (`hs.lang`); birinchi kirishda — `uz`. `document.documentElement.lang` joriy kodga teng.

## Tun/kun tugmasi

- Joyi: til tugmasi yonida (ikkala joyda ham). 44×44 px, belgisi: kunduzi — oy, tunda — quyosh.
  Ekran o'quvchi uchun nomi: `Tungi ko'rinish` / `Kunduzgi ko'rinish` (joriy tilda).
- Tanlov `localStorage` da (`hs.theme`: `light` | `dark`); saqlanmagan bo'lsa — telefon sozlamasi
  (`prefers-color-scheme`). `document.documentElement.dataset.theme` joriy qiymatga teng.
- Sahifa yuklanayotganda noto'g'ri rang bir lahza ko'rinmasin: `index.html` da kichik skript `hs.theme` ni React'dan
  oldin qo'yadi.

## Ranglar

Hamma rang `app.css` dagi tokenlar orqali; komponentlarda `bg-white` kabi qattiq rang qolmaydi (`surface` tokeni).

| Token | Kunduz | Tun |
|---|---|---|
| `ground` (fon) | `#F2F6FF` | `#0B1220` |
| `surface` (karta, maydon) | `#FFFFFF` | `#151E33` |
| `line` | `#D6E0F5` | `#26324D` |
| `ink` (matn) | `#0B1B3F` | `#E8EEFC` |
| `muted` | `#52628A` | `#9AA8C7` |
| `brand` | `#1A56FF` | `#1A56FF` |
| `brand-tint` | `#E4ECFF` | `#1C2A4D` |
| `accent` (sariq) | `#FFD60A` | `#FFD60A` |
| `ok` | `#17754A` | `#4ADE80` |
| `error` | `#B91C1C` | `#F87171` |

Ko'k karta ustidagi matn ikkala rejimda ham oq; sariq tugma ustidagi matn har doim `#0B1B3F`. Har juftlik kamida
4,5 : 1 — hisoblab tekshiriladi.

## Shrift

Sarlavha shrifti zanjiri: `'Space Grotesk Variable', 'Inter Variable', sans-serif`. Space Grotesk'da kirill harflari
yo'q, shuning uchun kirill matn avtomatik Inter'da chiqadi (Inter paketida kirill va kengaytirilgan kirill bor —
tekshiriladi: qozoqcha ә, ғ, қ, ң, ө, ұ, ү, һ, і va tojikcha ҳ, қ, ӣ, ҷ, ӯ, ғ). Yangi shrift paketi qo'shilmaydi.

## Server xatolari

Sayt server xatosini `code` bo'yicha joriy til lug'atidan ko'rsatadi (`t.errors[code]`); lug'atda bo'lmagan kod
bo'lsa — serverning o'zbekcha matni. Kodlar: `PHONE_INVALID`, `NAME_INVALID`, `PASSWORD_SHORT`, `PASSWORD_LONG`,
`ROLE_INVALID`, `PHONE_TAKEN`, `BAD_CREDENTIALS`, `UNAUTHENTICATED`, `TOO_MANY_ATTEMPTS`, `FORBIDDEN`, `NOT_FOUND`,
`INTERNAL`, `BAD_REQUEST`, `PAYLOAD_TOO_LARGE`, `NETWORK`. Matnlarning o'zbekchasi serverdagi bilan aynan bir xil.

## Tuzilish

- `src/i18n/LanguageProvider.tsx` — joriy til, `setLanguage`, saqlash, `html lang`; `useT()` joriy lug'atni beradi.
  Hamma sahifa va komponentlar statik `t` o'rniga `useT()` ni ishlatadi.
- `src/theme/ThemeProvider.tsx` — joriy rejim, `toggleTheme`, saqlash, `data-theme`.
- `src/components/LanguageSwitcher.tsx`, `src/components/ThemeToggle.tsx`, `src/components/flags.tsx`.
- `src/api/errors.ts` — `errorText(error, t): string` (yuqoridagi qoida).

## Testlar

- Til tanlansa butun sahifa matni o'zgaradi (masalan, kirish sahifasida `Kirish` → `Войти`), `html lang` o'zgaradi,
  `hs.lang` saqlanadi; sahifa qayta ochilganda o'sha til bilan ochiladi.
- Ro'yxatda 6 til, joriysi `aria-current`; `Escape` yopadi va fokus tugmaga qaytadi.
- Tun/kun tugmasi `data-theme` ni almashtiradi va saqlaydi; saqlanmagan bo'lsa `prefers-color-scheme` ga qaraydi.
- Xato kod bo'yicha tarjima qilinadi (rus tilida `BAD_CREDENTIALS`), noma'lum kod — server matni.
- Olti lug'atning kalitlari bir xil (typecheck), hech biri bo'sh qator saqlamaydi (test).
- Oldingi testlarning hammasi o'tadi.

## Tayyor bo'lgani

`pnpm --filter web test`, `pnpm typecheck`, `pnpm --filter web build` o'tadi; brauzerda 360 px da ikkala rejim va
kirill tilida ko'rib chiqiladi; GitHub'ga push qilinadi.
