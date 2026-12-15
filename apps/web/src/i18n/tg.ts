import type { Dictionary } from './index';

export const tg: Dictionary = {
  common: {
    appName: 'Home Service',
    phone: 'Рақами телефон',
    phonePlaceholder: '+998 90 123 45 67',
    password: 'Парол',
    retry: 'Аз нав кӯшиш кунед',
  },
  login: {
    title: 'Ворид шудан',
    submit: 'Ворид шудан',
    registerLink: 'Сабти ном',
  },
  register: {
    title: 'Сабти ном',
    roleLegend: 'Ҳамчун кӣ сабти ном мешавед?',
    roleCustomer: 'Ман мизоҷ ҳастам',
    roleMaster: 'Ман усто ҳастам',
    fullName: 'Ном ва насаб',
    passwordHint: 'Ақаллан 8 аломат',
    submit: 'Сабти ном',
    loginLink: 'Ҳисоб дорам, ворид шудан',
  },
  header: {
    logout: 'Баромадан',
  },
  loading: 'Бор шуда истодааст…',
  customer: {
    greeting: (name: string) => `Ассалому алейкум, ${name}`,
    title: 'Чӣ гуна кӯмак лозим аст?',
  },
  categories: {
    back: 'Бозгашт',
    comingSoon: 'Фармоиш додан ба наздикӣ фаъол мешавад',
    titles: {
      elektr: 'Электрик',
      santexnika: 'Сантехник',
    },
    subtitles: {
      elektr: 'Розетка, чароғ, автомат, сим',
      santexnika: 'Кран, қубур, унитаз, обгармкунак',
    },
    services: {
      elektrSocket: 'Иваз кардани розетка ё калид',
      elektrLamp: 'Насб кардани чароғ ё қандил',
      elektrBreaker: 'Санҷиш ва иваз кардани автомат',
      elektrWiring: 'Таъмири сим, расиши кӯтоҳ',
      elektrLine: 'Кашидани хати нав',
      elektrOther: 'Мушкилоти дигар',
      santexnikaTap: 'Иваз ё таъмири кран',
      santexnikaLeak: 'Қубур об мечаконад',
      santexnikaToilet: 'Унитаз ва дастшӯяк',
      santexnikaHeater: 'Насб ё таъмири обгармкунак',
      santexnikaClog: 'Қубур баста шудааст',
      santexnikaOther: 'Мушкилоти дигар',
    },
  },
  master: {
    pending: 'Ҳуҷҷатҳои шумо санҷида мешаванд. Пас аз тасдиқи админ шумо фармоиш гирифтанро оғоз мекунед.',
    approved: 'Шумо тасдиқ шудед. Фармоишҳо дар ҳамин ҷо намоён мешаванд.',
    rejected: 'Аризаи шумо рад карда шуд. Бо админ тамос гиред.',
  },
  admin: {
    customers: 'Мизоҷон',
    masters: 'Устоҳо',
    pendingMasters: 'Устоҳои мунтазири тасдиқ',
  },
  notFound: {
    title: 'Саҳифа ёфт нашуд',
    home: 'Ба саҳифаи асосӣ',
  },
  language: {
    label: 'Забон',
  },
  theme: {
    toDark: 'Намуди шабона',
    toLight: 'Намуди рӯзона',
  },
  errors: {
    unknown: 'Хатое рух дод. Аз нав кӯшиш кунед',
    NETWORK: 'Интернет нест. Пайваст шуда, аз нав кӯшиш кунед',
    PHONE_INVALID: 'Рақами телефон нодуруст аст. Намуна: +998 90 123 45 67',
    NAME_INVALID: 'Номи худро нависед',
    PASSWORD_SHORT: 'Парол бояд ақаллан 8 аломат дошта бошад',
    PASSWORD_LONG: 'Парол хеле дароз аст',
    ROLE_INVALID: 'Нақш нодуруст аст',
    PHONE_TAKEN: 'Ин рақам аллакай сабти ном шудааст',
    BAD_CREDENTIALS: 'Телефон ё парол нодуруст аст',
    UNAUTHENTICATED: 'Аввал ба система ворид шавед',
    TOO_MANY_ATTEMPTS: 'Кӯшишҳо аз ҳад зиёд. Пас аз як дақиқа аз нав кӯшиш кунед',
    FORBIDDEN: 'Шумо ба ин саҳифа дастрасӣ надоред',
    NOT_FOUND: 'Ёфт нашуд',
    INTERNAL: 'Дар сервер хато рух дод',
    BAD_REQUEST: 'Дархост нодуруст тартиб дода шудааст. Саҳифаро нав карда, аз нав кӯшиш кунед',
    PAYLOAD_TOO_LARGE: 'Маълумоти фиристодашуда хеле калон аст',
  },
};
