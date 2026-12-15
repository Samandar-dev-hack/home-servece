export const uz = {
  common: {
    appName: 'Home Service',
    phone: 'Telefon raqam',
    phonePlaceholder: '+998 90 123 45 67',
    password: 'Parol',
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
  customer: {},
  master: {},
  admin: {},
  notFound: {},
  errors: {
    network: "Internet yo'q. Ulanib, qayta urinib ko'ring",
    unknown: "Nimadir noto'g'ri ketdi. Qayta urinib ko'ring",
  },
} as const;
