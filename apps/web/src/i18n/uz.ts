export const uz = {
  common: {
    appName: 'Home Service',
    phone: 'Telefon raqam',
    phonePlaceholder: '+998 90 123 45 67',
    password: 'Parol',
    retry: 'Qayta urinish',
  },
  login: {
    title: 'Kirish',
    submit: 'Kirish',
    registerLink: "Ro'yxatdan o'tish",
  },
  register: {
    title: "Ro'yxatdan o'tish",
    roleLegend: "Kim sifatida ro'yxatdan o'tasiz?",
    roleCustomer: 'Men mijozman',
    roleMaster: 'Men ustaman',
    fullName: 'Ism va familiya',
    passwordHint: 'Kamida 8 ta belgi',
    submit: "Ro'yxatdan o'tish",
    loginLink: 'Hisobim bor, kirish',
  },
  header: {
    logout: 'Chiqish',
  },
  loading: 'Yuklanmoqda…',
  customer: {
    greeting: (name: string) => `Assalomu alaykum, ${name}`,
    title: 'Qanday yordam kerak?',
  },
  categories: {
    back: 'Orqaga',
    comingSoon: 'Buyurtma berish tez orada ishga tushadi',
    titles: {
      elektr: 'Elektrik',
      santexnika: 'Santexnik',
    },
    subtitles: {
      elektr: 'Rozetka, chiroq, avtomat, sim',
      santexnika: 'Kran, quvur, unitaz, suv isitgich',
    },
    services: {
      elektrSocket: 'Rozetka yoki kalit almashtirish',
      elektrLamp: "Chiroq yoki qandil o'rnatish",
      elektrBreaker: 'Avtomatni tekshirish va almashtirish',
      elektrWiring: "Sim ta'miri, qisqa tutashuv",
      elektrLine: 'Yangi liniya tortish',
      elektrOther: 'Boshqa muammo',
      santexnikaTap: "Kran almashtirish yoki ta'mirlash",
      santexnikaLeak: 'Quvur oqishi',
      santexnikaToilet: 'Unitaz va rakovina',
      santexnikaHeater: "Suv isitgich o'rnatish yoki ta'mirlash",
      santexnikaClog: 'Tiqilib qolgan quvur',
      santexnikaOther: 'Boshqa muammo',
    },
  },
  master: {
    pending: 'Hujjatlaringiz tekshirilmoqda. Admin tasdiqlagach, buyurtma ola boshlaysiz.',
    approved: "Siz tasdiqlangansiz. Buyurtmalar shu yerda ko'rinadi.",
    rejected: "Arizangiz rad etildi. Admin bilan bog'laning.",
  },
  admin: {
    customers: 'Mijozlar',
    masters: 'Ustalar',
    pendingMasters: 'Tasdiq kutayotgan ustalar',
  },
  notFound: {
    title: 'Sahifa topilmadi',
    home: 'Bosh sahifaga',
  },
  errors: {
    network: "Internet yo'q. Ulanib, qayta urinib ko'ring",
    unknown: "Nimadir noto'g'ri ketdi. Qayta urinib ko'ring",
  },
};
