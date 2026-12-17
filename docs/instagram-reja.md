# Instagram: har kuni bajarilgan ish videosi

## Hozir: kunlik «ilovani quryapmiz» Reel'i (2026-12-17 dan)

Samandar qarori: ustalar ishlay boshlaguncha har kun oxirida **loyihada bugun nima qilingani** Reel bo'ladi, kadrlarni
Claude o'zi yaratadi. Vosita — `~/Desktop/home-service-reels` (README'da tartib): Edge ilovani telefon o'lchamida ochadi,
demo hisob bilan kiradi, bugungi yangi ekranlarni bosib ko'rsatadi, ustiga yozuv va oxirida «do'stingizga yuboring»
kartasi qo'yiladi (1080×1920, 20–30 s). Har kuni 21:00 da rejalashtirilgan vazifa «Home Service: kunlik Reel» videoni
va caption'ni tayyorlab Samandarga yuboradi. Instagram'ga `post-reel.mjs` joylaydi — faqat Samandar o'sha videoga
«ha» deganidan keyin; Instagram'ga kirishni Samandar Edge oynasida bir marta o'zi qiladi.

Quyidagi reja — ustalar ishga tushgandan keyingi «bajarilgan ish» videolari uchun.

> Samandar qarori (2026-12-17): Home Service Instagram sahifasiga har kuni bitta Reel — ustalarimiz bajargan haqiqiy ish.
> Matnni (ssenariy, ekrandagi yozuv, caption, hashtag) Claude tayyorlaydi; tayyor videoni Claude o'z brauzer panelida
> joylaydi — har safar Samandar «ha» degandan keyin.
> Asos: `viral-instagram-reels`, `viral-hooks`, `viral-captions-and-ctas` skillari (`Samandar-dev-hack/claude-skills`).

## Bitta Reel qanday tuziladi (15–30 soniya)

| Vaqt | Nima ko'rinadi | Ekrandagi yozuv |
|---|---|---|
| 0–2 s | Muammo: uchqun chiqqan rozetka, oqayotgan quvur, o'chgan shchit | Muammo 3–5 so'zda: «Rozetka kuyib qoldi» |
| 2–15 s | Usta ishlayapti: 2–3 qisqa kadr, har biri boshqa burchakdan | Nima qilinyapti: «Simni almashtiramiz» |
| 15–25 s | Natija: o'sha burchakdan «keyin» kadri | «40 daqiqada tayyor · Chilonzor» |
| oxiri | Natija turibdi | «Uyida shunday rozetkasi bor do'stingizga yuboring» |

- Birinchi kadrda salom-alik, logo, «hammaga salom» bo'lmaydi: darrov muammo.
- Ovozsiz ko'rganda ham tushunilsin: har kadrda yirik yozuv, ekranning yuqori uchdan ikki qismida (profil to'rida 3:4 kesiladi).
- Oxiridagi chaqiriq «obuna bo'ling» emas, «yuboring»: Instagram yangi odamlarga ko'rsatishda yuborishni like'dan bir necha
  barobar qimmat hisoblaydi.

## Usta qanday suratga oladi

- Telefon tik (9:16), «oldin» va «keyin» bir xil joydan.
- Mijozning yuzi, uy raqami, ko'cha nomi, hujjatlari kadrga tushmaydi; mijoz roziligisiz uy ichi to'liq ko'rsatilmaydi.
- TikTok yoki CapCut belgisi (watermark) bo'lmasin: Instagram bunday videoni yangi odamlarga ko'rsatmaydi. Tahrir uchun
  Instagram'ning **Edits** ilovasi yoki belgisiz eksport.
- Har videoga bir qator: qaysi xizmat, tuman, qancha vaqt ketdi, narx.

## Har kungi tartib

1. Usta yoki Samandar kunning ishidan 3–6 ta qisqa kadr va bitta qator ma'lumot yuboradi.
2. Claude shu ish bo'yicha tayyorlaydi: 3 ta hook varianti, kadrlar tartibi, ekrandagi yozuvlar, caption, 3–5 hashtag.
3. Samandar videoni yig'adi (Edits) va tayyor faylni beradi. Claude caption bilan birga ko'rsatadi, Samandar «ha» desa
   Claude'ning brauzer panelida instagram.com orqali joylaydi. Instagram'ga kirish (parol, SMS kod) — faqat Samandar o'zi,
   panelda bir marta. Panel fayl yuklay olmasa, Samandar telefondan joylaydi, matn tayyor turadi.
4. Ertasi kuni Insights raqamlari (ko'rishlar, o'tkazib yuborish, yuborishlar, yangi obunachilar) Claude'ga beriladi —
   keyingi videolar shunga qarab o'zgaradi.

Haqiqiy ish bo'lmagan kuni zaif video joylanmaydi: skilldagi kuzatuv bo'yicha har kuni bo'sh video qo'yishdan haftada 3–5 ta
kuchli video yaxshiroq ishlaydi. Bo'sh kun uchun o'tgan ishdan «maslahat» videosi zaxirada turadi.

## Hafta ritmi

| Kun | Nima |
|---|---|
| Dushanba | Elektr ishi: oldin → keyin |
| Seshanba | Santexnika ishi: oldin → keyin |
| Chorshanba | Ishdan chiqqan maslahat: «Bu rozetkani o'zingiz tuzatmang, sababi…» |
| Payshanba | Usta bilan tanishuv: kim, necha yil tajriba, qaysi tumanlar |
| Juma | Eng tez qilingan ish (vaqt ekranda) |
| Shanba | Mijoz fikri (roziligi bilan, yuzsiz ham bo'ladi) |
| Yakshanba | Haftaning eng qiziq ishi |

## Caption shabloni

```
Toshkentda elektrik chaqirish — rozetka kuydi, 40 daqiqada tuzatildi
Chilonzor. Usta Home Service orqali keldi: ko'rik 50 000 so'm, narx oldindan ma'lum.
Uyida eski rozetkasi bor do'stingizga yuboring.
#toshkent #elektrik #santexnik #uyxizmati #homeservice
```

- Birinchi qator — odam qidiradigan so'zlar (Instagram va Google caption'ni qidiruvda o'qiydi).
- Hashtag 3–5 ta, ko'p emas: ular ko'rishlarni oshirmaydi.
- Sayt hali serverda emas: chaqiriqda havola yo'q, aloqa — Instagram DM. Sayt chiqqach profil havolasiga qo'yiladi.

## Boshlash uchun kerak

- Instagram sahifa nomi va turi (Business yoki Creator: Business'da trend musiqalar cheklangan).
- Birinchi bajarilgan ish kadrlari.
- 1 000 obunachidan keyin yangi videolar avval **Trial Reels** (faqat obuna bo'lmaganlarga) bilan sinaladi.
