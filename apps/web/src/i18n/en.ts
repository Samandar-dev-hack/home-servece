import type { Dictionary } from './index';

export const en: Dictionary = {
  common: {
    appName: 'Home Service',
    phone: 'Phone number',
    phonePlaceholder: '+998 90 123 45 67',
    password: 'Password',
    retry: 'Try again',
  },
  login: {
    title: 'Log in',
    submit: 'Log in',
    registerLink: 'Sign up',
  },
  register: {
    title: 'Sign up',
    roleLegend: 'Who are you?',
    roleCustomer: "I'm a customer",
    roleMaster: "I'm a specialist",
    fullName: 'Full name',
    passwordHint: 'At least 8 characters',
    submit: 'Sign up',
    loginLink: 'Already have an account? Log in',
  },
  header: {
    logout: 'Log out',
  },
  loading: 'Loading…',
  customer: {
    greeting: (name: string) => `Hello, ${name}`,
    title: 'What do you need help with?',
  },
  categories: {
    back: 'Back',
    comingSoon: 'Ordering will be available soon',
    titles: {
      elektr: 'Electrician',
      santexnika: 'Plumber',
    },
    subtitles: {
      elektr: 'Sockets, lights, breakers, wiring',
      santexnika: 'Taps, pipes, toilets, water heaters',
    },
    services: {
      elektrSocket: 'Replace a socket or switch',
      elektrLamp: 'Install a light or chandelier',
      elektrBreaker: 'Check or replace a circuit breaker',
      elektrWiring: 'Wiring repair, short circuit',
      elektrLine: 'Run a new circuit',
      elektrOther: 'Something else',
      santexnikaTap: 'Replace or repair a tap',
      santexnikaLeak: 'Leaking pipe',
      santexnikaToilet: 'Toilet and sink',
      santexnikaHeater: 'Install or repair a water heater',
      santexnikaClog: 'Blocked pipe',
      santexnikaOther: 'Something else',
    },
  },
  master: {
    pending: 'Your documents are being checked. Once an admin approves you, you can start taking orders.',
    approved: "You're approved. Orders will appear here.",
    rejected: 'Your application was rejected. Please contact an admin.',
  },
  admin: {
    customers: 'Customers',
    masters: 'Specialists',
    pendingMasters: 'Specialists awaiting approval',
  },
  notFound: {
    title: 'Page not found',
    home: 'Go to home page',
  },
  language: {
    label: 'Language',
  },
  theme: {
    toDark: 'Dark mode',
    toLight: 'Light mode',
  },
  errors: {
    unknown: 'Something went wrong. Please try again',
    NETWORK: 'No internet connection. Connect and try again',
    PHONE_INVALID: 'Invalid phone number. Example: +998 90 123 45 67',
    NAME_INVALID: 'Enter your name',
    PASSWORD_SHORT: 'Password must be at least 8 characters',
    PASSWORD_LONG: 'Password is too long',
    ROLE_INVALID: 'Invalid role',
    PHONE_TAKEN: 'This number is already registered',
    BAD_CREDENTIALS: 'Wrong phone number or password',
    UNAUTHENTICATED: 'Please log in first',
    TOO_MANY_ATTEMPTS: 'Too many attempts. Try again in a minute',
    FORBIDDEN: "You don't have access to this page",
    NOT_FOUND: 'Not found',
    INTERNAL: 'Server error',
    BAD_REQUEST: 'Invalid request. Refresh the page and try again',
    PAYLOAD_TOO_LARGE: 'The data you sent is too large',
  },
};
