/**
 * English and Telugu text for the loyalty card, the join page and the
 * reminder notifications.
 *
 * Kept apart from lib/i18n (the public site's dictionary) on purpose: the
 * card pages live outside the public layout, and this file has no
 * `next/headers` import, so client components and the cron route can both
 * use it. The language itself is still the site's `lang` cookie — switching
 * on the card switches the website too, and the other way round.
 *
 * Templates use {token} placeholders; `fill()` replaces them. In the two
 * "add to home screen" steps, {icon} marks where the browser's icon goes and
 * *asterisks* mark the menu item to show in bold.
 */

export type CardLocale = 'en' | 'te';

export function fill(template: string, params: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in params ? String(params[key]) : match
  );
}

const en = {
  switchTo: 'తెలుగు',
  switchAria: 'తెలుగులో చూడండి',

  loyaltyCard: 'Loyalty card',
  tabCard: 'Card',
  tabShop: 'Shop',
  tabRewards: 'Rewards',
  tabFamily: 'Family',
  tabsAria: 'Card sections',
  ringAria: '{n} of {total} months done',
  qrEnlarge: 'Tap the code to enlarge',
  qrClose: 'Close',
  shopTile: 'The shop',
  medDayPassedShort: 'Visit when you can',
  doctorNote: 'Book a visit with our doctors',
  levelPlum: 'Member',
  levelSilver: 'Silver member',
  levelGold: 'Gold member',
  memberSince: 'Member since',
  friendCode: 'Friend code',
  qrAria: 'Your card QR code',
  showAtCounter: 'Show this at the counter every month',
  showAtCounterShort: 'Show this at the counter',

  monthlyVisits: 'Monthly visits',
  discountDoneTitle: '{pct}% off this month',
  discountDueTitle: 'Your {pct}% month is here',
  discountDoneDetail: 'Month {n} — every bill this month is {pct}% off.',
  discountDueDetail: 'Visit this month and your whole bill is {pct}% off.',
  doneTitle: 'Month {n} of {total} done',
  doneNextDiscount: 'Come back next month for {pct}% off.',
  moreOne: '1 more month to go.',
  moreMany: '{left} more months to go.',
  thenDiscount: 'Then 2 months at {pct}% off your whole bill.',
  dueTitle: 'Month {n} is waiting',
  dueDetail: 'Visit this month to keep your streak going.',
  startTitle: 'Start your {total} months',
  startAgainTitle: 'Start a new streak',
  startDetail: 'Your first visit counts as month 1.',
  brokenDetail: 'A month was missed, so the count starts again with your next visit.',
  rules:
    'Buy your monthly generic medicines here for {total} months in a row, and your next 2 months are {pct}% off the whole bill. One visit counts per month. Missing a month starts the count again.',
  pctOff: '{pct}% off',
  silverFrom: 'Silver from month {n}',
  goldFrom: 'Gold from month {n}',

  yourRewards: 'Your rewards',
  rewardLine: '{pct}% off one {item}',
  proteinPowder: 'protein powder',
  welcomeGift: 'Welcome gift. Ready at the counter.',
  welcomeGiftFrom: 'Welcome gift — invited by {name}. Ready at the counter.',
  forInviting: 'For inviting a friend. Ready at the counter.',
  friendJoined: '{name} joined with your code',
  friendPending: 'Your {pct}% off a protein powder unlocks after their first purchase.',

  offersTitle: 'Offers for members',
  offerUntil: 'Until {date}',
  askOnWhatsApp: 'Ask on WhatsApp',
  offerWhatsAppText: 'Hello, I saw this offer on my loyalty card: {title}',

  inviteTitle: 'Invite a friend',
  inviteBody:
    'Your friend gets {friend}% off a protein powder. After their first purchase, you get {you}% off one too.',
  share: 'Share on WhatsApp',
  friendsJoinedOne: '1 friend has joined with your code',
  friendsJoinedMany: '{n} friends have joined with your code',
  inviteText:
    'I buy my medicines at The Pharma Generic House, Governerpeta, Vijayawada. Join with my link and get {pct}% off a protein powder:\n\n{url}',

  medDayLabel: 'Next medicine day',
  medDayDaysLeft: '{n} days left',
  medDayTomorrow: 'Tomorrow',
  medDayToday: 'Today is your medicine day',
  medDayPassed: 'Your medicine day was {date}. Visit the shop when you can.',

  shopTitle: 'At the shop',
  orderButton: 'Order my medicines',
  orderHint: 'Opens WhatsApp. You can add a photo of your prescription before you send.',
  orderText: 'Hello, this is {name}. Please keep my monthly medicines ready. I will come to collect them.',
  medsTitle: 'My medicines',
  medsEmpty: 'Add your regular medicines once. They are sent with every order.',
  medsPrivacy: 'Saved only on this phone.',
  medsAddPlaceholder: 'Add a medicine',
  medsAdd: 'Add',
  medsRemove: 'Remove {name}',
  medsInOrder: 'My medicines:',
  callShop: 'Call',
  directions: 'Directions',
  labTest: 'Lab test',
  doctor: 'Doctor',
  labTestText: 'Hello, this is {name}. I would like to book a lab test.',
  labNote: 'Lab tests: associated with ThyroCare.',

  medSearchTitle: 'Check a medicine',
  medSearchPlaceholder: 'Medicine or salt name',
  medSearchOnList: 'On our list',
  medSearchAdd: 'Add {name} to my medicines',
  medSearchAdded: '{name} is in my medicines',
  medSearchAskText: 'Hello, this is {name}. Is this available: {item}?',
  medSearchNone: 'Not on our list. Ask us and we will check.',
  medSearchNote: 'Please confirm with us before you come.',
  medSearchLoading: 'Searching…',
  medSearchFailed: 'Could not open the list. Ask us on WhatsApp instead.',

  familyTitle: 'Family cards on this phone',
  familyBody: 'Keep the cards of your parents or spouse on this phone and switch with one tap.',
  familyOpen: 'Open',
  familyRemove: 'Remove the card of {name} from this phone',
  familyHow: 'To add one, open their card link on this phone once. It is saved here.',
  familyNew: 'No card yet? Get a new card',

  remindTitle: 'Monthly reminder',
  remindBody: 'We will remind you on your medicine day and before the month ends, so you never lose your streak.',
  remindOn: 'Turn on reminders',
  remindIsOn: 'Reminders are on',
  remindIsOnBody: 'We will remind you on this phone on your medicine day, and if a month is about to be missed.',
  remindOff: 'Turn off',
  remindIosHint:
    'On iPhone, add this card to your home screen first. Then open it from there to turn on reminders.',
  remindBlocked:
    "Notifications are blocked for this site. Allow them in your phone's settings to get reminders.",
  remindFailed: 'Could not turn on reminders. Please try again.',

  homeTitle: 'Keep this card on your phone',
  homeInstallBody: 'Add it to your home screen and it opens like an app.',
  homeInstallButton: 'Add to home screen',
  homeIosStep1: 'Open this page in *Safari* and tap {icon} at the bottom',
  homeIosStep2: 'Choose *Add to Home Screen*',
  homeAndroidStep1: 'Tap {icon} at the top of Chrome',
  homeAndroidStep2: 'Choose *Add to Home screen*',
  homeHide: 'Hide this tip',

  setupOne: '1 small step left',
  setupMany: '{n} small steps left',

  joinEyebrow: 'Free loyalty card',
  joinInvited: '{name} invited you',
  joinTitle: 'Your card, right on your phone',
  joinOffer1: '{total} months in a row.',
  joinOffer2: 'Next 2 months {pct}% off.',
  joinSub: 'Show your card each month when you buy your generic medicines. Free. No app to install.',
  joinRule: 'One visit a month counts. Missing a month starts the count again.',
  joinSampleNote: 'A sample card. Yours carries your own name.',
  homeRowHelper: '{total} months in a row, next 2 months {pct}% off',

  posterScan: 'Scan to get your card',
  posterAnyPhone: 'Opens on any phone. No app needed.',
  posterStep1: 'Scan the code',
  posterStep2: 'Enter your name and mobile number',
  posterStep3: 'Show your card at the counter every month',
  posterMonthTitle: 'One visit a month',
  posterMonthBody:
    'Show your card when you buy your monthly generic medicines. Missing a month starts the count again.',
  joinTitleInvited: '{pct}% off a protein powder, on us',
  joinBulletWelcome: 'Your welcome gift: {pct}% off one protein powder, any brand.',
  joinBulletStreak:
    'Buy your monthly generic medicines here {total} months in a row, and the next 2 months are {pct}% off.',
  joinBulletFriends: 'Invite friends and earn protein powder rewards.',
  formName: 'Your name',
  formNamePlaceholder: 'e.g. Uma Shankar',
  formMobile: 'Mobile number',
  formMobilePlaceholder: '10 digits',
  formSubmit: 'Get my card',
  formFinePrint: 'Free. We use your number only for your card. Questions?',
  errInvalidName: 'Please enter your name.',
  errInvalidPhone: 'Please enter a 10-digit mobile number.',
  errExists:
    'This number already has a card. Ask us at the counter and we will send it to you on WhatsApp.',
  errBadReferrer: 'That invite code was not found. You can still get a card without it.',
  errFailed: 'Something went wrong. Please try again, or ask us at the counter.',
  errBadRefLink: 'That invite link was not recognised. You can still get a card.',

  finderTitle: "Your card isn't saved on this phone",
  finderBody:
    'Open the card link we sent you on WhatsApp, or ask us at the counter to send it again.',
  finderCall: 'Call {phone}',
  finderNew: 'New here? Get a card',

  pushDue: 'Month {n} is waiting. Visit by {day} {month} to keep your streak.',
  pushDiscount: 'Your {pct}% off month is here. Visit by {day} {month} to use it.',
  pushOwnDay: 'Today is your day to buy your monthly generic medicines.',
  pushOwnDayDiscount: 'Today is your day to buy your monthly generic medicines — and this month your whole bill is {pct}% off.',
  pushDay11: 'You have not picked up your generic medicines this month yet. Visit the shop when you can.',
  pushTest: 'Test message: reminders are working on this phone.',
  pushReady: 'Your medicines are packed and ready. Come and collect them.',
};

export type CardStrings = typeof en;

const te: CardStrings = {
  switchTo: 'English',
  switchAria: 'View in English',

  loyaltyCard: 'లాయల్టీ కార్డ్',
  tabCard: 'కార్డ్',
  tabShop: 'షాప్',
  tabRewards: 'రివార్డులు',
  tabFamily: 'కుటుంబం',
  tabsAria: 'కార్డ్ విభాగాలు',
  ringAria: '{total} నెలల్లో {n} పూర్తయ్యాయి',
  qrEnlarge: 'పెద్దదిగా చూడటానికి కోడ్‌ను నొక్కండి',
  qrClose: 'మూసివేయండి',
  shopTile: 'షాప్',
  medDayPassedShort: 'వీలైనప్పుడు రండి',
  doctorNote: 'మా డాక్టర్లతో అపాయింట్‌మెంట్ బుక్ చేయండి',
  levelPlum: 'మెంబర్',
  levelSilver: 'సిల్వర్ మెంబర్',
  levelGold: 'గోల్డ్ మెంబర్',
  memberSince: 'చేరిన నెల',
  friendCode: 'ఫ్రెండ్ కోడ్',
  qrAria: 'మీ కార్డ్ QR కోడ్',
  showAtCounter: 'ప్రతి నెలా కౌంటర్‌లో ఇది చూపించండి',
  showAtCounterShort: 'కౌంటర్‌లో ఇది చూపించండి',

  monthlyVisits: 'నెలవారీ కొనుగోళ్లు',
  discountDoneTitle: 'ఈ నెల {pct}% తగ్గింపు',
  discountDueTitle: 'మీ {pct}% తగ్గింపు నెల వచ్చేసింది',
  discountDoneDetail: '{n}వ నెల — ఈ నెలలో ప్రతి బిల్లుపై {pct}% తగ్గింపు.',
  discountDueDetail: 'ఈ నెల రండి — మీ మొత్తం బిల్లుపై {pct}% తగ్గింపు.',
  doneTitle: '{total} నెలల్లో {n}వ నెల పూర్తయింది',
  doneNextDiscount: 'వచ్చే నెల రండి — {pct}% తగ్గింపు మీదే.',
  moreOne: 'ఇంకా 1 నెల.',
  moreMany: 'ఇంకా {left} నెలలు.',
  thenDiscount: 'తర్వాతి 2 నెలలు మొత్తం బిల్లుపై {pct}% తగ్గింపు.',
  dueTitle: '{n}వ నెల మిగిలి ఉంది',
  dueDetail: 'మీ వరుస కొనసాగాలంటే ఈ నెలలో ఒకసారి రండి.',
  startTitle: 'మీ {total} నెలలు మొదలుపెట్టండి',
  startAgainTitle: 'మళ్లీ మొదలుపెట్టండి',
  startDetail: 'మీ మొదటి కొనుగోలు 1వ నెలగా లెక్కలోకి వస్తుంది.',
  brokenDetail: 'ఒక నెల తప్పిపోయింది, కాబట్టి మీ తదుపరి కొనుగోలుతో లెక్క మళ్లీ మొదలవుతుంది.',
  rules:
    'వరుసగా {total} నెలలు మీ నెలవారీ జెనరిక్ మందులు ఇక్కడే తీసుకోండి — తర్వాతి 2 నెలలు మొత్తం బిల్లుపై {pct}% తగ్గింపు. నెలకు ఒక కొనుగోలు లెక్కలోకి వస్తుంది. ఒక నెల తప్పితే లెక్క మళ్లీ మొదలవుతుంది.',
  pctOff: '{pct}% ఆఫ్',
  silverFrom: '{n}వ నెల నుంచి సిల్వర్',
  goldFrom: '{n}వ నెల నుంచి గోల్డ్',

  yourRewards: 'మీ రివార్డులు',
  rewardLine: 'ఒక {item}‌పై {pct}% తగ్గింపు',
  proteinPowder: 'ప్రోటీన్ పౌడర్',
  welcomeGift: 'స్వాగత బహుమతి. కౌంటర్‌లో అడగండి.',
  welcomeGiftFrom: 'స్వాగత బహుమతి — {name} ఆహ్వానించారు. కౌంటర్‌లో అడగండి.',
  forInviting: 'స్నేహితుడిని ఆహ్వానించినందుకు. కౌంటర్‌లో అడగండి.',
  friendJoined: '{name} మీ కోడ్‌తో చేరారు',
  friendPending: 'వారి మొదటి కొనుగోలు తర్వాత ప్రోటీన్ పౌడర్‌పై మీకు {pct}% తగ్గింపు లభిస్తుంది.',

  offersTitle: 'మెంబర్లకు ఆఫర్లు',
  offerUntil: '{date} వరకు',
  askOnWhatsApp: 'WhatsApp లో అడగండి',
  offerWhatsAppText: 'నమస్తే, నా లాయల్టీ కార్డ్‌లో ఈ ఆఫర్ చూశాను: {title}',

  inviteTitle: 'స్నేహితుడిని ఆహ్వానించండి',
  inviteBody:
    'మీ స్నేహితుడికి ప్రోటీన్ పౌడర్‌పై {friend}% తగ్గింపు. వారి మొదటి కొనుగోలు తర్వాత మీకు కూడా {you}% తగ్గింపు.',
  share: 'WhatsApp లో షేర్ చేయండి',
  friendsJoinedOne: '1 స్నేహితుడు మీ కోడ్‌తో చేరారు',
  friendsJoinedMany: '{n} మంది స్నేహితులు మీ కోడ్‌తో చేరారు',
  inviteText:
    'నేను నా మందులు ది ఫార్మా జెనెరిక్ హౌస్ (గవర్నర్‌పేట, విజయవాడ) లో తీసుకుంటాను. నా లింక్‌తో చేరి ప్రోటీన్ పౌడర్‌పై {pct}% తగ్గింపు పొందండి:\n\n{url}',

  medDayLabel: 'తదుపరి మందుల రోజు',
  medDayDaysLeft: 'ఇంకా {n} రోజులు',
  medDayTomorrow: 'రేపు',
  medDayToday: 'ఈ రోజు మీ మందుల రోజు',
  medDayPassed: 'మీ మందుల రోజు {date} దాటింది. వీలైనప్పుడు షాప్‌కి రండి.',

  shopTitle: 'షాప్‌లో',
  orderButton: 'నా మందులు ఆర్డర్ చేయండి',
  orderHint: 'WhatsApp తెరుచుకుంటుంది. పంపే ముందు మీ ప్రిస్క్రిప్షన్ ఫోటో జత చేయవచ్చు.',
  orderText: 'నమస్తే, నేను {name}. నా నెలవారీ మందులు సిద్ధంగా ఉంచండి. నేను వచ్చి తీసుకుంటాను.',
  medsTitle: 'నా మందులు',
  medsEmpty: 'మీ నెలవారీ మందులను ఒకసారి చేర్చండి. ప్రతి ఆర్డర్‌తో అవి పంపబడతాయి.',
  medsPrivacy: 'ఈ ఫోన్‌లో మాత్రమే సేవ్ అవుతాయి.',
  medsAddPlaceholder: 'మందు పేరు చేర్చండి',
  medsAdd: 'చేర్చు',
  medsRemove: '{name} తీసివేయండి',
  medsInOrder: 'నా మందులు:',
  callShop: 'కాల్',
  directions: 'దారి',
  labTest: 'ల్యాబ్ టెస్ట్',
  doctor: 'డాక్టర్',
  labTestText: 'నమస్తే, నేను {name}. నేను ల్యాబ్ టెస్ట్ బుక్ చేయాలనుకుంటున్నాను.',
  labNote: 'ల్యాబ్ టెస్ట్‌లు: థైరోకేర్ అసోసియేట్.',

  medSearchTitle: 'మందు ఉందో చూడండి',
  medSearchPlaceholder: 'మందు లేదా సాల్ట్ పేరు',
  medSearchOnList: 'మా జాబితాలో ఉంది',
  medSearchAdd: '{name} నా మందుల్లో చేర్చండి',
  medSearchAdded: '{name} నా మందుల్లో ఉంది',
  medSearchAskText: 'నమస్తే, నేను {name}. ఇది ఉందా: {item}?',
  medSearchNone: 'మా జాబితాలో లేదు. మమ్మల్ని అడగండి, చూసి చెబుతాం.',
  medSearchNote: 'వచ్చే ముందు మాతో నిర్ధారించుకోండి.',
  medSearchLoading: 'వెతుకుతున్నాం…',
  medSearchFailed: 'జాబితా తెరవలేకపోయాం. WhatsApp లో అడగండి.',

  familyTitle: 'ఈ ఫోన్‌లో కుటుంబ కార్డులు',
  familyBody: 'మీ తల్లిదండ్రులు లేదా జీవిత భాగస్వామి కార్డులను ఈ ఫోన్‌లో ఉంచి, ఒక్క ట్యాప్‌తో మార్చుకోండి.',
  familyOpen: 'తెరవండి',
  familyRemove: '{name} కార్డ్‌ను ఈ ఫోన్ నుండి తీసివేయండి',
  familyHow: 'చేర్చడానికి, వారి కార్డ్ లింక్‌ను ఈ ఫోన్‌లో ఒకసారి తెరవండి. అది ఇక్కడ సేవ్ అవుతుంది.',
  familyNew: 'ఇంకా కార్డ్ లేదా? కొత్త కార్డ్ పొందండి',

  remindTitle: 'నెలవారీ రిమైండర్',
  remindBody: 'మీ మందుల రోజున, నెల ముగిసే ముందు మేము గుర్తు చేస్తాం — మీ వరుస తప్పిపోదు.',
  remindOn: 'రిమైండర్లు ఆన్ చేయండి',
  remindIsOn: 'రిమైండర్లు ఆన్‌లో ఉన్నాయి',
  remindIsOnBody: 'మీ మందుల రోజున, ఏదైనా నెల తప్పిపోయేలా ఉంటే ఈ ఫోన్‌లో గుర్తు చేస్తాం.',
  remindOff: 'ఆఫ్ చేయండి',
  remindIosHint:
    'iPhone లో ముందుగా ఈ కార్డ్‌ని హోమ్ స్క్రీన్‌కి యాడ్ చేయండి. తర్వాత అక్కడి నుంచి తెరిచి రిమైండర్లు ఆన్ చేయండి.',
  remindBlocked:
    'ఈ సైట్‌కి నోటిఫికేషన్లు బ్లాక్ అయ్యాయి. రిమైండర్ల కోసం ఫోన్ సెట్టింగ్స్‌లో అనుమతించండి.',
  remindFailed: 'రిమైండర్లు ఆన్ కాలేదు. మళ్లీ ప్రయత్నించండి.',

  homeTitle: 'ఈ కార్డ్‌ని మీ ఫోన్‌లో ఉంచుకోండి',
  homeInstallBody: 'హోమ్ స్క్రీన్‌కి యాడ్ చేస్తే యాప్ లాగా తెరుచుకుంటుంది.',
  homeInstallButton: 'హోమ్ స్క్రీన్‌కి యాడ్ చేయండి',
  homeIosStep1: 'ఈ పేజీని *Safari* లో తెరిచి, కింద ఉన్న {icon} నొక్కండి',
  homeIosStep2: '*Add to Home Screen* ఎంచుకోండి',
  homeAndroidStep1: 'Chrome పైన ఉన్న {icon} నొక్కండి',
  homeAndroidStep2: '*Add to Home screen* ఎంచుకోండి',
  homeHide: 'ఈ సూచన దాచండి',

  setupOne: 'ఇంకా 1 చిన్న పని మిగిలింది',
  setupMany: 'ఇంకా {n} చిన్న పనులు మిగిలాయి',

  joinEyebrow: 'ఉచిత లాయల్టీ కార్డ్',
  joinInvited: '{name} మిమ్మల్ని ఆహ్వానించారు',
  joinTitle: 'మీ కార్డ్, మీ ఫోన్‌లోనే',
  joinOffer1: 'వరుసగా {total} నెలలు.',
  joinOffer2: 'తర్వాతి 2 నెలలు {pct}% తగ్గింపు.',
  joinSub: 'ప్రతి నెలా జెనరిక్ మందులు తీసుకునేటప్పుడు మీ కార్డ్ చూపించండి. ఉచితం. యాప్ అవసరం లేదు.',
  joinRule: 'నెలకు ఒక కొనుగోలు లెక్కలోకి వస్తుంది. ఒక నెల తప్పితే లెక్క మళ్లీ మొదలవుతుంది.',
  joinSampleNote: 'ఇది నమూనా కార్డ్. మీ కార్డ్‌లో మీ పేరు ఉంటుంది.',
  homeRowHelper: 'వరుసగా {total} నెలలు, తర్వాతి 2 నెలలు {pct}% తగ్గింపు',

  posterScan: 'స్కాన్ చేసి మీ కార్డ్ పొందండి',
  posterAnyPhone: 'ఏ ఫోన్‌లోనైనా తెరుచుకుంటుంది. యాప్ అవసరం లేదు.',
  posterStep1: 'కోడ్ స్కాన్ చేయండి',
  posterStep2: 'మీ పేరు, మొబైల్ నంబర్ రాయండి',
  posterStep3: 'ప్రతి నెలా కౌంటర్‌లో మీ కార్డ్ చూపించండి',
  posterMonthTitle: 'నెలకు ఒక కొనుగోలు',
  posterMonthBody:
    'నెలవారీ జెనరిక్ మందులు తీసుకునేటప్పుడు మీ కార్డ్ చూపించండి. ఒక నెల తప్పితే లెక్క మళ్లీ మొదలవుతుంది.',
  joinTitleInvited: 'ప్రోటీన్ పౌడర్‌పై {pct}% తగ్గింపు — మా తరఫున',
  joinBulletWelcome: 'మీ స్వాగత బహుమతి: ఏ బ్రాండ్ అయినా ఒక ప్రోటీన్ పౌడర్‌పై {pct}% తగ్గింపు.',
  joinBulletStreak:
    'వరుసగా {total} నెలలు మీ నెలవారీ జెనరిక్ మందులు ఇక్కడే తీసుకోండి — తర్వాతి 2 నెలలు {pct}% తగ్గింపు.',
  joinBulletFriends: 'స్నేహితులను ఆహ్వానించి ప్రోటీన్ పౌడర్ రివార్డులు పొందండి.',
  formName: 'మీ పేరు',
  formNamePlaceholder: 'ఉదా. ఉమా శంకర్',
  formMobile: 'మొబైల్ నంబర్',
  formMobilePlaceholder: '10 అంకెలు',
  formSubmit: 'నా కార్డ్ పొందండి',
  formFinePrint: 'ఉచితం. మీ నంబర్‌ని మీ కార్డ్ కోసం మాత్రమే వాడతాం. సందేహాలా?',
  errInvalidName: 'దయచేసి మీ పేరు రాయండి.',
  errInvalidPhone: 'దయచేసి 10 అంకెల మొబైల్ నంబర్ రాయండి.',
  errExists: 'ఈ నంబర్‌కి ఇప్పటికే కార్డ్ ఉంది. కౌంటర్‌లో అడగండి — WhatsApp లో పంపిస్తాం.',
  errBadReferrer: 'ఆ ఆహ్వాన కోడ్ దొరకలేదు. అది లేకుండా కూడా కార్డ్ పొందవచ్చు.',
  errFailed: 'ఏదో పొరపాటు జరిగింది. మళ్లీ ప్రయత్నించండి, లేదా కౌంటర్‌లో అడగండి.',
  errBadRefLink: 'ఆ ఆహ్వాన లింక్ సరిగ్గా లేదు. అయినా కార్డ్ పొందవచ్చు.',

  finderTitle: 'మీ కార్డ్ ఈ ఫోన్‌లో సేవ్ కాలేదు',
  finderBody: 'మేము WhatsApp లో పంపిన కార్డ్ లింక్ తెరవండి, లేదా కౌంటర్‌లో అడిగితే మళ్లీ పంపిస్తాం.',
  finderCall: '{phone} కి కాల్ చేయండి',
  finderNew: 'కొత్తవారా? కార్డ్ పొందండి',

  pushDue: '{n}వ నెల మిగిలి ఉంది. మీ వరుస కొనసాగాలంటే {month} {day} లోపు రండి.',
  pushDiscount: 'మీ {pct}% తగ్గింపు నెల వచ్చేసింది. {month} {day} లోపు రండి.',
  pushOwnDay: 'ఈ రోజు మీ నెలవారీ జెనరిక్ మందులు కొనే రోజు.',
  pushOwnDayDiscount: 'ఈ రోజు మీ నెలవారీ జెనరిక్ మందులు కొనే రోజు — ఈ నెల మీ మొత్తం బిల్లుపై {pct}% తగ్గింపు.',
  pushDay11: 'ఈ నెల మీ జెనరిక్ మందులు ఇంకా తీసుకోలేదు. వీలైనప్పుడు షాప్‌కి రండి.',
  pushTest: 'పరీక్ష సందేశం: ఈ ఫోన్‌లో రిమైండర్లు పని చేస్తున్నాయి.',
  pushReady: 'మీ మందులు సిద్ధంగా ఉన్నాయి. వచ్చి తీసుకోండి.',
};

const STRINGS: Record<CardLocale, CardStrings> = { en, te };

export function cardStrings(locale: CardLocale): CardStrings {
  return STRINGS[locale] ?? en;
}
