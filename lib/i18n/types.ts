/**
 * The shape of a complete UI dictionary.
 *
 * Every public-facing string lives here. Both dictionaries are declared with
 * `satisfies Dictionary`, so a key added to English but forgotten in Telugu is
 * a compile error rather than a stray English word on a Telugu page.
 *
 * What is deliberately NOT in here: admin-entered content (product names,
 * doctor bios, review text, announcement copy), brand names, phone numbers,
 * times, and currency — those stay exactly as stored.
 */
export type Locale = 'en' | 'te';

export const LOCALES: Locale[] = ['en', 'te'];
export const DEFAULT_LOCALE: Locale = 'en';

export interface Dictionary {
  langPrompt: {
    question: string;
    yes: string;
    no: string;
  };

  toggle: {
    /** Label shown on the pill — the language it switches TO. */
    switchTo: string;
    ariaLabel: string;
  };

  nav: {
    home: string;
    products: string;
    doctors: string;
    diagnostics: string;
    loyalty: string;
    about: string;
    contact: string;
    callUs: string;
    call: string;
    whatsapp: string;
    openMenu: string;
    closeMenu: string;
    homeAria: string;
  };

  hero: {
    estTagline: string;
    eyebrow: string;
    headline: string;
    subhead: string;
    sendRx: string;
    rxHelper: string;
    browse: string;
    bookAppt: string;
    photoAlt: string;
  };

  trustbar: {
    builtOnTrust: string;
    thyro: string;
    homeCollection: string;
  };

  offer: {
    eyebrow: string;
    heading: string;
    learnMore: string;
    cards: { title: string; body: string }[];
  };

  dock: {
    heading: string;
    tiles: { label: string; helper: string }[];
  };

  today: {
    eyebrow: string;
    noDoctors: string;
    testDayToday: string;
    testDayTomorrow: string;
    testDayIn: string;
    book: string;
  };

  stats: {
    eyebrow: string;
    customersDaily: string;
    rxDaily: string;
    rxSince: string;
    years: string;
    caption: string;
  };

  founder: {
    eyebrow: string;
    heading: string;
    subhead: string;
    photoComingSoon: string;
    closingLine: string;
  };

  contrast: {
    line1: string;
    line2: string;
  };

  rx: {
    eyebrow: string;
    forLabel: string;
    forValue: string;
    fromLabel: string;
    fromValue: string;
    directionsLabel: string;
    /** Sits ahead of the live hours summary on the Directions row. */
    visitAnyDay: string;
    refillsLabel: string;
    refillsValue: string;
    signature: string;
    founderLabel: string;
  };

  doctors: {
    eyebrow: string;
    heading: string;
    sub: string;
    availableToday: string;
    next: string;
    byRequest: string;
    book: string;
    request: string;
    none: string;
    pageEyebrow: string;
    pageHeading: string;
    pageSub: string;
    days: string;
    time: string;
    fee: string;
    onRequestNote: string;
    prevAria: string;
    nextAria: string;
    scrollLeft: string;
    scrollRight: string;
    closeAria: string;
    prevBanner: string;
    nextBanner: string;
    bannerNav: string;
    whatsappFloat: string;
    availableTodayAt: string;
    nextAvailable: string;
    suggestedNote: string;
    bookEyebrow: string;
    requestEyebrow: string;
  };

  videos: {
    loadError: string;
    eyebrow: string;
    heading: string;
    sub: string;
    customerStory: string;
    product: string;
    shopUpdate: string;
    playAria: string;
    closeAria: string;
  };

  reviews: {
    eyebrow: string;
    heading: string;
    sub: string;
    readAll: string;
    reviewsOnGoogle: string;
    onGoogle: string;
  };

  diagnostics: {
    /** Scene-setting line above the eyebrow on the diagnostics sections. */
    sceneOpener: string;
    eyebrow: string;
    heading: string;
    body: string;
    bookTest: string;
    showing: string;
    viewAll: string;
    pageHeading: string;
    sundayEyebrow: string;
    sundayHeading: string;
    sundayBody: string;
    seeAllTests: string;
    availableEyebrow: string;
    availableHeading: string;
    availableSub: string;
    howEyebrow: string;
    howHeading: string;
    howSub: string;
    steps: { title: string; body: string }[];
    associatedWith: string;
    thyroBody: string;
    none: string;
    testDay: string;
    walkIn: string;
  };

  shelves: {
    eyebrow: string;
    heading: string;
    sub: string;
    browseLink: string;
    tiles: { title: string; body: string }[];
  };

  aboutTeaser: {
    eyebrow: string;
    heading: string;
    body1: string;
    body2: string;
    readMore: string;
    photoAlt: string;
  };

  contactCta: {
    heading: string;
    sub: string;
    visit: string;
  };

  footer: {
    shop: string;
    browse: string;
    services: string;
    getInTouch: string;
    tagline: string;
    bottomTagline: string;
    whatsappUs: string;
    contactForm: string;
    privacy: string;
    terms: string;
    call: string;
    rights: string;
    categories: { general: string; pharma: string; ayurvedic: string; cosmetic: string };
    registrations: { title: string; dl20b: string; dl21b: string; gstin: string; hfr: string; hpid: string };
  };

  products: {
    eyebrow: string;
    heading: string;
    sub: string;
    searchPlaceholder: string;
    all: string;
    general: string;
    pharma: string;
    ayurvedic: string;
    cosmetic: string;
    outOfStock: string;
    inStock: string;
    none: string;
    noneFiltered: string;
    outOfStockLong: string;
    askOnWhatsapp: string;
    askMessage: string;
    quickViewClose: string;
    ownBrand: string;
    tabDirectory: string;
    tabFeatured: string;
  };

  directory: {
    searchPlaceholder: string;
    all: string;
    medicine: string;
    herbal: string;
    surgical: string;
    wellness: string;
    general: string;
    /** Contains {n}. */
    count: string;
    /** Contains {n} and {total}. */
    countFiltered: string;
    empty: string;
    add: string;
    added: string;
    letterJump: string;
    /** Contains {name}. */
    askAria: string;
    /** Heading over the category cards. */
    browseHeading: string;
    /** The view that holds every item. */
    allItems: string;
    /** Returns to the category cards. */
    back: string;
    /** Contains {from}, {to} and {total}. */
    showing: string;
    prev: string;
    next: string;
    /** Contains {page} and {pages}. */
    pageOf: string;
    /** One line under each category card. */
    blurbs: {
      medicine: string;
      herbal: string;
      surgical: string;
      wellness: string;
      general: string;
      all: string;
    };
  };

  about: {
    eyebrow: string;
    heading: string;
    p1: string;
    p2: string;
    p3: string;
    p4: string;
    p5: string;
    valuesEyebrow: string;
    valuesHeading: string;
    values: { title: string; body: string }[];
    closingHeading: string;
    closingBody: string;
    contactUs: string;
    browseShelves: string;
  };

  contact: {
    eyebrow: string;
    heading: string;
    sub: string;
    callEyebrow: string;
    whatsappEyebrow: string;
    visitEyebrow: string;
    callUsEyebrow: string;
    whatsappMsgEyebrow: string;
    tapToCall: string;
    chatOnWhatsapp: string;
    openChat: string;
    openInMaps: string;
    openWhatsapp: string;
    getDirections: string;
    sendEyebrow: string;
    sendHeading: string;
    sendSub: string;
    shopHours: string;
    mapTitle: string;
  };

  forms: {
    name: string;
    fullName: string;
    phone: string;
    phonePlaceholder: string;
    emailOpt: string;
    age: string;
    address: string;
    message: string;
    messagePlaceholder: string;
    date: string;
    time: string;
    pickDate: string;
    pickTime: string;
    notes: string;
    notesPlaceholder: string;
    atShop: string;
    homeCollection: string;
    send: string;
    sendMessage: string;
    sending: string;
    submit: string;
    cancel: string;
    required: string;
    invalidPhone: string;
    invalidAge: string;
    nameRequired: string;
    messageRequired: string;
    unavailable: string;
    whereCollect: string;
    homeAddress: string;
    agePlaceholder: string;
    emailPlaceholder: string;
    addressPlaceholder: string;
    addressRequired: string;
    sendAndWhatsapp: string;
    successAppointment: string;
    successTest: string;
    successMessage: string;
    successEnquiry: string;
    errorGeneric: string;
  };

  cart: {
    enquiry: string;
    yourEnquiry: string;
    addToEnquiry: string;
    added: string;
    sendWhatsApp: string;
    submitEnquiry: string;
    reserve: string;
    empty: string;
    noItems: string;
    addFromProducts: string;
    openAria: string;
    closeAria: string;
    yourEnquiryAria: string;
    increaseAria: string;
    decreaseAria: string;
    removeAria: string;
    itemsLabel: string;
    whatsappIntro: string;
  };

  whatsappHelper: {
    online: string;
    offlineAt: string;
    greeting: string;
    replyNoteDefault: string;
    chipOrder: string;
    chipTest: string;
    chipDoctor: string;
    startChat: string;
    close: string;
    openHelper: string;
    msgTest: string;
    msgDoctor: string;
    msgGeneric: string;
  };

  search: {
    open: string;
    placeholder: string;
    products: string;
    tests: string;
    doctors: string;
    empty: string;
    close: string;
  };

  banner: {
    dismiss: string;
    regionLabel: string;
  };

  status: {
    openNow: string;
    closingSoon: string;
    closed: string;
    opensAt: string;
    opensTomorrow: string;
    opensOn: string;
  };

  common: {
    bookATest: string;
    everyDay: string;
    today: string;
    suggestedTimes: string;
    closedLabel: string;
    days: { mon: string; tue: string; wed: string; thu: string; fri: string; sat: string; sun: string };
    fullDays: {
      monday: string; tuesday: string; wednesday: string; thursday: string;
      friday: string; saturday: string; sunday: string;
    };
    specialties: { nadi: string; physiotherapy: string; homeopathy: string };
  };

  callback: {
    heading: string;
    /** Contains {phone}; the placeholder becomes a tel: link. */
    sub: string;
    placeholder: string;
    submit: string;
    submitting: string;
    invalid: string;
    successOpen: string;
    /** Contains {time} — the clock time the shop next opens. */
    successClosed: string;
    slideHeading: string;
    /** Contains {phone}. */
    slideSub: string;
    dismiss: string;
  };

  faq: {
    eyebrow: string;
    heading: string;
  };

  legal: {
    teNotice: string;
    eyebrow: string;
    privacyTitle: string;
    termsTitle: string;
  };

  notFound: {
    heading: string;
    line: string;
    home: string;
    products: string;
    contact: string;
    whatsappCta: string;
  };

  /** Words that arrived with the Fresh clinic look. */
  fresh: {
    mainMenu: string;
    sections: string;
    menu: string;
    close: string;
    callNumber: string;
    heroSearchLabel: string;
    heroSearchPlaceholder: string;
    search: string;
    capTestSub: string;
    capTimeTop: string;
    capTimeBottom: string;
    bookATest: string;
    ratingOutOf: string;
    reviewsCount: string;
    readThem: string;
    saltSearchLabel: string;
    itemReadyOne: string;
    itemReadyMany: string;
    back: string;
    reserveShort: string;
    noShelfMatch: string;
    sampleCardAria: string;
    sampleCardNote: string;
    sampleName: string;
    cardFinePrint: string;
  };

  /** The two drawn helper cards: prescription on WhatsApp, refill reminder. */
  helpers: {
    rx: {
      title: string;
      body: string;
    };
    refill: {
      title: string;
      body: string;
      open: string;
      name: string;
      phone: string;
      date: string;
      agree: string;
      submit: string;
      submitting: string;
      errName: string;
      errDate: string;
      errAgree: string;
      errBusy: string;
      errGeneric: string;
      /** Contains {name} and {date}. */
      done: string;
      /** Contains {name}. Shown when the medicines finish within three days. */
      doneSoon: string;
    };
  };
}
