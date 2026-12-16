# Kutib olish va «jonli» dizayn — ish rejasi

> **Holat: tayyor (2026-12-16).**

> Sana: 2026-12-16. **Samandar so'rovi:** saytga kirganda mijozni ikki videodagidek kutib olish («Dashboard V22» —
> ochilish ekrani va doira bilan kirish; «Glassy Login» — oynasimon karta, suzuvchi sharlar, ✓ va «Salom, ism»).
> Qaror: «bizdagi dizaynga moslashtir» — ranglar o'zgarmaydi (ko'k `#1A56FF`, sariq `#FFD60A`), videolardan faqat
> muhit va harakat olinadi.

## Nima bo'ladi

1. **Ochilish ekrani** — sayt ochilganda (brauzer sessiyasida bir marta): to'q ko'k fon, nur, logo va nom; keyin
   o'rtadan kattalashgan doira orqali sayt ochiladi (~1,6 s). Bosilsa darhol yopiladi.
2. **Fon** — ko'k va sariq yumshoq tuman; kirish va ro'yxatdan o'tishda yana suzib yuruvchi 3D sharlar (ko'k, sariq).
3. **Oynasimon kartalar** — kirish kartasi, bo'limlar, xizmatlar ro'yxati: yarim shaffof, xira oyna, mayin soya.
4. **Parol kuchi chizig'i** — ro'yxatdan o'tishda 4 bo'lak (faqat ko'rinish; matnli izoh o'z joyida).
5. **Kutib olish sahifasi `/salom`** — kirish yoki ro'yxatdan o'tishdan keyin: ✓ belgisi, ism bosh harfi, «Salom,
   Ali!», konfetti. Mijozga «Qanday yordam kerak?» va Elektrik / Santexnik tugmalari; usta va adminga «Davom etish».
6. **Harakat** — sahifa xiralashib ochiladi, kartalar ketma-ket chiqadi, bosilganda biroz kichrayadi, sichqonchada
   ko'tariladi; narxlar sanab chiqadi.

## Qoidalar

- Telefonda «harakatni kamaytirish» yoqilgan bo'lsa: ochilish ekrani, konfetti, sharlar harakati va sanash yo'q.
- Yangi paket qo'shilmaydi (faqat CSS va React).
- Hamma yangi matnlar 6 tilda. Ochilish ekrani va konfetti ekran o'quvchidan yashirin.
- Tun rejimi ham shu uslubda (to'q oyna, xiraroq nur).
