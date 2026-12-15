import type { Dictionary } from './index';

export const ru: Dictionary = {
  common: {
    appName: 'Home Service',
    phone: 'Номер телефона',
    phonePlaceholder: '+998 90 123 45 67',
    password: 'Пароль',
    retry: 'Повторить',
  },
  login: {
    title: 'Вход',
    submit: 'Войти',
    registerLink: 'Зарегистрироваться',
  },
  register: {
    title: 'Регистрация',
    roleLegend: 'Кем вы регистрируетесь?',
    roleCustomer: 'Я клиент',
    roleMaster: 'Я мастер',
    fullName: 'Имя и фамилия',
    passwordHint: 'Не менее 8 символов',
    submit: 'Зарегистрироваться',
    loginLink: 'Уже есть аккаунт? Войти',
  },
  header: {
    logout: 'Выйти',
  },
  loading: 'Загрузка…',
  customer: {
    greeting: (name: string) => `Здравствуйте, ${name}`,
    title: 'Чем вам помочь?',
  },
  categories: {
    back: 'Назад',
    comingSoon: 'Оформление заказа скоро заработает',
    titles: {
      elektr: 'Электрик',
      santexnika: 'Сантехник',
    },
    subtitles: {
      elektr: 'Розетки, свет, автоматы, проводка',
      santexnika: 'Краны, трубы, унитаз, водонагреватель',
    },
    services: {
      elektrSocket: 'Замена розетки или выключателя',
      elektrLamp: 'Установка светильника или люстры',
      elektrBreaker: 'Проверка и замена автомата',
      elektrWiring: 'Ремонт проводки, короткое замыкание',
      elektrLine: 'Прокладка новой линии',
      elektrOther: 'Другая проблема',
      santexnikaTap: 'Замена или ремонт крана',
      santexnikaLeak: 'Протекает труба',
      santexnikaToilet: 'Унитаз и раковина',
      santexnikaHeater: 'Установка или ремонт водонагревателя',
      santexnikaClog: 'Засор в трубе',
      santexnikaOther: 'Другая проблема',
    },
  },
  master: {
    pending: 'Ваши документы на проверке. Когда администратор их одобрит, вы начнёте получать заказы.',
    approved: 'Вы одобрены. Заказы будут появляться здесь.',
    rejected: 'Ваша заявка отклонена. Свяжитесь с администратором.',
  },
  admin: {
    customers: 'Клиенты',
    masters: 'Мастера',
    pendingMasters: 'Мастера на проверке',
  },
  notFound: {
    title: 'Страница не найдена',
    home: 'На главную',
  },
  language: {
    label: 'Язык',
  },
  theme: {
    toDark: 'Ночной режим',
    toLight: 'Дневной режим',
  },
  errors: {
    unknown: 'Что-то пошло не так. Попробуйте ещё раз',
    NETWORK: 'Нет интернета. Подключитесь и попробуйте ещё раз',
    PHONE_INVALID: 'Неверный номер телефона. Пример: +998 90 123 45 67',
    NAME_INVALID: 'Введите имя',
    PASSWORD_SHORT: 'Пароль должен содержать не менее 8 символов',
    PASSWORD_LONG: 'Пароль слишком длинный',
    ROLE_INVALID: 'Неверная роль',
    PHONE_TAKEN: 'Этот номер уже зарегистрирован',
    BAD_CREDENTIALS: 'Неверный телефон или пароль',
    UNAUTHENTICATED: 'Сначала войдите в систему',
    TOO_MANY_ATTEMPTS: 'Слишком много попыток. Попробуйте через минуту',
    FORBIDDEN: 'У вас нет доступа к этой странице',
    NOT_FOUND: 'Не найдено',
    INTERNAL: 'Ошибка на сервере',
    BAD_REQUEST: 'Неверный запрос. Обновите страницу и попробуйте ещё раз',
    PAYLOAD_TOO_LARGE: 'Отправлено слишком много данных',
  },
};
