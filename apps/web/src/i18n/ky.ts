import type { Dictionary } from './index';

export const ky: Dictionary = {
  common: {
    appName: 'Home Service',
    phone: 'Телефон номери',
    phonePlaceholder: '+998 90 123 45 67',
    password: 'Сырсөз',
    retry: 'Кайталоо',
  },
  login: {
    title: 'Кирүү',
    submit: 'Кирүү',
    registerLink: 'Катталуу',
  },
  register: {
    title: 'Катталуу',
    roleLegend: 'Ким катары катталасыз?',
    roleCustomer: 'Мен кардармын',
    roleMaster: 'Мен устамын',
    fullName: 'Аты-жөнү',
    passwordHint: 'Кеминде 8 белги',
    submit: 'Катталуу',
    loginLink: 'Аккаунтум бар, кирүү',
  },
  header: {
    logout: 'Чыгуу',
  },
  loading: 'Жүктөлүүдө…',
  customer: {
    greeting: (name: string) => `Саламатсызбы, ${name}`,
    title: 'Кандай жардам керек?',
  },
  categories: {
    back: 'Артка',
    comingSoon: 'Буйрутма берүү жакында иштей баштайт',
    titles: {
      elektr: 'Электрик',
      santexnika: 'Сантехник',
    },
    subtitles: {
      elektr: 'Розетка, чырак, автомат, зым',
      santexnika: 'Кран, түтүк, унитаз, суу ысыткыч',
    },
    services: {
      elektrSocket: 'Розетканы же өчүргүчтү алмаштыруу',
      elektrLamp: 'Чырак же люстра орнотуу',
      elektrBreaker: 'Автоматты текшерүү жана алмаштыруу',
      elektrWiring: 'Зымды оңдоо, кыска туташуу',
      elektrLine: 'Жаңы линия тартуу',
      elektrOther: 'Башка көйгөй',
      santexnikaTap: 'Кранды алмаштыруу же оңдоо',
      santexnikaLeak: 'Түтүктөн суу агат',
      santexnikaToilet: 'Унитаз жана раковина',
      santexnikaHeater: 'Суу ысыткычты орнотуу же оңдоо',
      santexnikaClog: 'Түтүк бүтөлүп калды',
      santexnikaOther: 'Башка көйгөй',
    },
  },
  master: {
    pending: 'Документтериңиз текшерилүүдө. Администратор ырастагандан кийин буйрутма ала баштайсыз.',
    approved: 'Сиз ырасталдыңыз. Буйрутмалар ушул жерде көрүнөт.',
    rejected: 'Арызыңыз четке кагылды. Администратор менен байланышыңыз.',
  },
  admin: {
    customers: 'Кардарлар',
    masters: 'Усталар',
    pendingMasters: 'Ырастоону күткөн усталар',
  },
  notFound: {
    title: 'Барак табылган жок',
    home: 'Башкы бетке',
  },
  language: {
    label: 'Тил',
  },
  theme: {
    toDark: 'Түнкү көрүнүш',
    toLight: 'Күндүзгү көрүнүш',
  },
  errors: {
    unknown: 'Бир нерсе туура эмес болду. Кайра аракет кылып көрүңүз',
    NETWORK: 'Интернет жок. Туташып, кайра аракет кылып көрүңүз',
    PHONE_INVALID: 'Телефон номери туура эмес. Үлгү: +998 90 123 45 67',
    NAME_INVALID: 'Атыңызды жазыңыз',
    PASSWORD_SHORT: 'Сырсөз кеминде 8 белгиден турушу керек',
    PASSWORD_LONG: 'Сырсөз өтө узун',
    ROLE_INVALID: 'Роль туура эмес',
    PHONE_TAKEN: 'Бул номер катталган',
    BAD_CREDENTIALS: 'Телефон же сырсөз туура эмес',
    UNAUTHENTICATED: 'Адегенде системага кириңиз',
    TOO_MANY_ATTEMPTS: 'Аракет өтө көп. Бир мүнөттөн кийин кайра аракет кылып көрүңүз',
    FORBIDDEN: 'Бул баракка кирүүгө уруксатыңыз жок',
    NOT_FOUND: 'Табылган жок',
    INTERNAL: 'Серверде ката кетти',
    BAD_REQUEST: 'Сурам туура эмес түзүлгөн. Баракты жаңылап, кайра аракет кылып көрүңүз',
    PAYLOAD_TOO_LARGE: 'Жөнөтүлгөн маалымат өтө чоң',
  },
};
