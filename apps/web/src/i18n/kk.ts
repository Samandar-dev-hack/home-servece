import type { Dictionary } from './index';

export const kk: Dictionary = {
  common: {
    appName: 'Home Service',
    phone: 'Телефон нөмірі',
    phonePlaceholder: '+998 90 123 45 67',
    password: 'Құпиясөз',
    retry: 'Қайталау',
  },
  login: {
    title: 'Кіру',
    submit: 'Кіру',
    registerLink: 'Тіркелу',
  },
  register: {
    title: 'Тіркелу',
    roleLegend: 'Кім ретінде тіркелесіз?',
    roleCustomer: 'Мен клиентпін',
    roleMaster: 'Мен шебермін',
    fullName: 'Аты-жөні',
    passwordHint: 'Кемінде 8 таңба',
    submit: 'Тіркелу',
    loginLink: 'Аккаунтым бар, кіру',
  },
  header: {
    logout: 'Шығу',
  },
  loading: 'Жүктелуде…',
  customer: {
    greeting: (name: string) => `Сәлеметсіз бе, ${name}`,
    title: 'Қандай көмек керек?',
  },
  categories: {
    back: 'Артқа',
    comingSoon: 'Тапсырыс беру жақында іске қосылады',
    titles: {
      elektr: 'Электрик',
      santexnika: 'Сантехник',
    },
    subtitles: {
      elektr: 'Розетка, шам, автомат, сым',
      santexnika: 'Кран, құбыр, унитаз, су жылытқыш',
    },
    services: {
      elektrSocket: 'Розетканы немесе ажыратқышты ауыстыру',
      elektrLamp: 'Шам немесе люстра орнату',
      elektrBreaker: 'Автоматты тексеру және ауыстыру',
      elektrWiring: 'Сымды жөндеу, қысқа тұйықталу',
      elektrLine: 'Жаңа желі тарту',
      elektrOther: 'Басқа мәселе',
      santexnikaTap: 'Кранды ауыстыру немесе жөндеу',
      santexnikaLeak: 'Құбырдан су ағады',
      santexnikaToilet: 'Унитаз және раковина',
      santexnikaHeater: 'Су жылытқышты орнату немесе жөндеу',
      santexnikaClog: 'Құбыр бітеліп қалды',
      santexnikaOther: 'Басқа мәселе',
    },
  },
  master: {
    pending: 'Құжаттарыңыз тексерілуде. Әкімші растағаннан кейін тапсырыс ала бастайсыз.',
    approved: 'Сіз расталдыңыз. Тапсырыстар осы жерде көрінеді.',
    rejected: 'Өтінішіңіз қабылданбады. Әкімшімен хабарласыңыз.',
  },
  admin: {
    customers: 'Клиенттер',
    masters: 'Шеберлер',
    pendingMasters: 'Растауды күтіп тұрған шеберлер',
  },
  notFound: {
    title: 'Бет табылмады',
    home: 'Басты бетке',
  },
  language: {
    label: 'Тіл',
  },
  theme: {
    toDark: 'Түнгі көрініс',
    toLight: 'Күндізгі көрініс',
  },
  errors: {
    unknown: 'Қате орын алды. Қайталап көріңіз',
    NETWORK: 'Интернет жоқ. Қосылып, қайталап көріңіз',
    PHONE_INVALID: 'Телефон нөмірі қате. Үлгі: +998 90 123 45 67',
    NAME_INVALID: 'Атыңызды жазыңыз',
    PASSWORD_SHORT: 'Құпиясөз кемінде 8 таңбадан тұруы керек',
    PASSWORD_LONG: 'Құпиясөз тым ұзын',
    ROLE_INVALID: 'Рөл қате',
    PHONE_TAKEN: 'Бұл нөмір бұрыннан тіркелген',
    BAD_CREDENTIALS: 'Телефон немесе құпиясөз қате',
    UNAUTHENTICATED: 'Алдымен жүйеге кіріңіз',
    TOO_MANY_ATTEMPTS: 'Тым көп әрекет жасалды. Бір минуттан кейін қайталап көріңіз',
    FORBIDDEN: 'Бұл бетке кіруге рұқсатыңыз жоқ',
    NOT_FOUND: 'Табылмады',
    INTERNAL: 'Серверде қате орын алды',
    BAD_REQUEST: 'Сұрау қате құрылған. Бетті жаңартып, қайталап көріңіз',
    PAYLOAD_TOO_LARGE: 'Жіберілген деректер тым үлкен',
  },
};
