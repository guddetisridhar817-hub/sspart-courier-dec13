import {
  Apple,
  Armchair,
  Camera,
  Carrot,
  Car,
  ChefHat,
  Cookie,
  Droplets,
  Drumstick,
  Flame,
  Gift,
  GlassWater,
  GraduationCap,
  Hammer,
  IceCreamCone,
  Megaphone,
  Package,
  Pill,
  Pizza,
  Refrigerator,
  Scissors,
  Shirt,
  ShoppingBasket,
  Smartphone,
  Snowflake,
  Sparkles,
  Sprout,
  Stethoscope,
  TestTube2,
  UtensilsCrossed,
  WashingMachine,
  Wheat,
  Wrench,
  Zap,
} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';
import type {Coord, SavedAddress, ServiceItem, UserProfile} from './types';

export const CARE_PHONE = '9491954341';
export const CARE_DEV_PHONE = '9491954341';
export const DEV_BYPASS_PHONE = '9491954341';
export const DEV_DELIVERY_UID = 'dev_delivery_9491954341';
export const DEV_TECH_UID = 'dev_tech_9491954341';
export const PARTNER_TEST_PHONE = '9059415231';
export const PARTNER_TEST_PASSWORD = '123456';
export const PARTNER_TEST_UID = 'partner_test_9059415231';
export const PARTNER_TEST_ID = 'SSP-9059';
export const PARTNER_TEST_TECH_ID = 'TECH-9059';

export const BRAND_LOGO_URL = '/mitrospot-logo.png';
export const HERO_BANNER_IMAGE_URL = '/assets/aistudio/file_0000000005288211afd95a4848ce352a_4e5e606f.png';
export const SCOOTERS_BANNER_IMAGE_URL = '/assets/aistudio/1796373661989_e2b78981.png';
export const GOODS_AUTO_TROLLEY_BANNER_URL = '/src/assets/images/goods_auto_trolley_banner_1797409440332.jpg';
export const EV_SCOOTER_RENTAL_IMAGE_URL = '/assets/aistudio/5_9b0b7484-52f1-4405-9f81-a17c8ca02857_3c50f1ff_d550a4b3.png';
export const RIDEGO_LOGO_URL = '/assets/ridego_logo_1796478210366.jpg';
export const CELEBRATION_BANNER_URL = '/assets/celebration_banner_1796480284669.jpg';
export const TECH_VISIT_QR_IMAGE = '/assets/aistudio/IMG-20260106-WA0005_3__cc1186a0.jpg';
export const UPI_ID = '73383001@ubin';
export const UPI_MERCHANT_NAME = 'KARTY TRANSPORTATION';
export const UPI_PAY_URL =
  'upi://pay?pa=73383001@ubin&pn=KARTY%20TRANSPORTATION&am=199&cu=INR&tn=MitroSpot%20Technician%20Visiting%20Charge';

export const HYDERABAD_LOCALITIES: string[] = [
  'Vanasthalipuram',
  'LB Nagar',
  'Ameerpet',
  'Dilsukhnagar',
  'Madhapur',
  'Kukatpally',
  'Secunderabad',
  'Gachibowli',
  'Uppal',
  'Jubilee Hills',
  'Banjara Hills',
  'Miyapur',
];

export const DEFAULT_HYD_COORD: Coord = {lat: 17.385, lng: 78.4867};
export const SPOT_MAP_DEFAULT_COORD: Coord = {lat: 17.3268, lng: 78.5562};

export const LOCALITY_COORDS: Record<string, Coord> = {
  Vanasthalipuram: {lat: 17.3292, lng: 78.5567},
  'LB Nagar': {lat: 17.3457, lng: 78.5522},
  Ameerpet: {lat: 17.4375, lng: 78.4482},
  Dilsukhnagar: {lat: 17.3688, lng: 78.5247},
  Madhapur: {lat: 17.4483, lng: 78.3915},
  Kukatpally: {lat: 17.4948, lng: 78.3996},
  Secunderabad: {lat: 17.4399, lng: 78.4983},
  Gachibowli: {lat: 17.4401, lng: 78.3489},
  Uppal: {lat: 17.4018, lng: 78.5602},
  'Jubilee Hills': {lat: 17.4326, lng: 78.4071},
  'Banjara Hills': {lat: 17.4156, lng: 78.4347},
  Miyapur: {lat: 17.4968, lng: 78.3614},
};

export const EXTRA_LOCALITY_COORDS: Record<string, Coord> = {
  వనస్థలీపురం: LOCALITY_COORDS.Vanasthalipuram,
  'ఎల్బీ నగర్': LOCALITY_COORDS['LB Nagar'],
  'ఎల్ బి నగర్': LOCALITY_COORDS['LB Nagar'],
  అమీర్‌పేట్: LOCALITY_COORDS.Ameerpet,
  దిల్‌సుఖ్‌నగర్: LOCALITY_COORDS.Dilsukhnagar,
  మాదాపూర్: LOCALITY_COORDS.Madhapur,
  కూకట్‌పల్లి: LOCALITY_COORDS.Kukatpally,
  సికింద్రాబాద్: LOCALITY_COORDS.Secunderabad,
  గచ్చిబౌలి: LOCALITY_COORDS.Gachibowli,
  ఉప్పల్: LOCALITY_COORDS.Uppal,
  'జూబ్లీ హిల్స్': LOCALITY_COORDS['Jubilee Hills'],
  'బంజారా హిల్స్': LOCALITY_COORDS['Banjara Hills'],
  మియాపూర్: LOCALITY_COORDS.Miyapur,
  turkayamjal: {lat: 17.2775, lng: 78.5878},
  తుర్కయంజాల్: {lat: 17.2775, lng: 78.5878},
  hayathnagar: {lat: 17.3266, lng: 78.6056},
  హయత్‌నగర్: {lat: 17.3266, lng: 78.6056},
  'hitec city': LOCALITY_COORDS.Madhapur,
  hitech: LOCALITY_COORDS.Madhapur,
  begumpet: {lat: 17.4436, lng: 78.4616},
  abids: {lat: 17.3905, lng: 78.4774},
  koti: {lat: 17.3834, lng: 78.4864},
  mehdipatnam: {lat: 17.3958, lng: 78.4312},
  shamshabad: {lat: 17.2544, lng: 78.4048},
  kondapur: {lat: 17.4622, lng: 78.3568},
  attapur: {lat: 17.3679, lng: 78.4307},
  chaitanyapuri: {lat: 17.3694, lng: 78.5349},
  kothapet: {lat: 17.3728, lng: 78.5446},
  nagole: {lat: 17.3792, lng: 78.5608},
  tarnaka: {lat: 17.4279, lng: 78.5324},
  habsiguda: {lat: 17.4193, lng: 78.5413},
  nacharam: {lat: 17.4288, lng: 78.5586},
  ecil: {lat: 17.4694, lng: 78.5698},
  kompally: {lat: 17.5378, lng: 78.4847},
  alwal: {lat: 17.4986, lng: 78.5042},
  sainikpuri: {lat: 17.4844, lng: 78.5453},
  nizampet: {lat: 17.5159, lng: 78.3823},
  bachupally: {lat: 17.5472, lng: 78.3746},
  manikonda: {lat: 17.4054, lng: 78.3835},
  tolichowki: {lat: 17.3982, lng: 78.4146},
  malakpet: {lat: 17.3738, lng: 78.5041},
  champapet: {lat: 17.3459, lng: 78.5161},
  'bn reddy': {lat: 17.3193, lng: 78.5621},
  'b.n. reddy': {lat: 17.3193, lng: 78.5621},
  meerpet: {lat: 17.3173, lng: 78.5262},
  almasguda: {lat: 17.3081, lng: 78.5321},
  badangpet: {lat: 17.3025, lng: 78.5284},
  balapur: {lat: 17.3046, lng: 78.5082},
  bowenpally: {lat: 17.4696, lng: 78.4775},
  somajiguda: {lat: 17.4242, lng: 78.4596},
  panjagutta: {lat: 17.4262, lng: 78.4512},
  khairatabad: {lat: 17.4106, lng: 78.4609},
  nampally: {lat: 17.3902, lng: 78.4673},
  himayatnagar: {lat: 17.4018, lng: 78.4847},
  narayanaguda: {lat: 17.3976, lng: 78.4912},
  amberpet: {lat: 17.3917, lng: 78.5167},
  malkajgiri: {lat: 17.4481, lng: 78.5321},
  balanagar: {lat: 17.4664, lng: 78.4452},
  moosapet: {lat: 17.4694, lng: 78.4239},
  erragadda: {lat: 17.4547, lng: 78.4342},
  'sr nagar': {lat: 17.4426, lng: 78.4421},
  yousufguda: {lat: 17.4346, lng: 78.4265},
  chandanagar: {lat: 17.4926, lng: 78.3278},
  lingampally: {lat: 17.4932, lng: 78.3183},
  nallagandla: {lat: 17.4682, lng: 78.3086},
  kokapet: {lat: 17.3924, lng: 78.3323},
  narsingi: {lat: 17.3866, lng: 78.3563},
  'financial district': {lat: 17.4191, lng: 78.3422},
  madinaguda: {lat: 17.4935, lng: 78.3401},
  hafeezpet: {lat: 17.4792, lng: 78.3564},
  boduppal: {lat: 17.4126, lng: 78.5844},
  peerzadiguda: {lat: 17.4071, lng: 78.5973},
  ramanthapur: {lat: 17.3941, lng: 78.5393},
  karmanghat: {lat: 17.3405, lng: 78.5349},
  saroornagar: {lat: 17.3564, lng: 78.5305},
  saidabad: {lat: 17.3602, lng: 78.5089},
  'pedda amberpet': {lat: 17.3198, lng: 78.6458},
  ibrahimpatnam: {lat: 17.1904, lng: 78.6477},
  'vaidehi nagar': {lat: 17.3268, lng: 78.5562},
  'వైదేహి నగర్': {lat: 17.3268, lng: 78.5562},
  dilshuknagar: LOCALITY_COORDS.Dilsukhnagar,
  'dilsukh nagar': LOCALITY_COORDS.Dilsukhnagar,
  'dilshukh nagar': LOCALITY_COORDS.Dilsukhnagar,
  'దిల్సుఖ్ నగర్': LOCALITY_COORDS.Dilsukhnagar,
  దిల్సుఖ్‌నగర్: LOCALITY_COORDS.Dilsukhnagar,
  'hayath nagar': {lat: 17.3266, lng: 78.6056},
  hayatnagar: {lat: 17.3266, lng: 78.6056},
  'lb nagar': LOCALITY_COORDS['LB Nagar'],
  'l.b. nagar': LOCALITY_COORDS['LB Nagar'],
  'l b nagar': LOCALITY_COORDS['LB Nagar'],
  హయత్నగర్: {lat: 17.3266, lng: 78.6056},
  చైతన్యపురి: {lat: 17.3694, lng: 78.5349},
  కొత్తపేట: {lat: 17.3728, lng: 78.5446},
  నాగోల్: {lat: 17.3792, lng: 78.5608},
  తార్నాక: {lat: 17.4279, lng: 78.5324},
  హబ్సిగూడ: {lat: 17.4193, lng: 78.5413},
  కొండాపూర్: {lat: 17.4622, lng: 78.3568},
  అత్తాపూర్: {lat: 17.3679, lng: 78.4307},
  మణికొండ: {lat: 17.4054, lng: 78.3835},
  టోలిచౌకి: {lat: 17.3982, lng: 78.4146},
  మలక్‌పేట్: {lat: 17.3738, lng: 78.5041},
  మీర్‌పేట్: {lat: 17.3173, lng: 78.5262},
  కొంపల్లి: {lat: 17.5378, lng: 78.4847},
  మల్కాజిగిరి: {lat: 17.4481, lng: 78.5321},
};

export const TIME_SLOTS: {id: string; te: string; en: string}[] = [
  {id: 'now', te: 'వెంటనే (60 నిమిషాల్లో)', en: 'Express (Within 60 mins)'},
  {id: 'morning', te: 'ఉదయం (9:00 AM – 12:00 PM)', en: 'Morning (9:00 AM – 12:00 PM)'},
  {id: 'afternoon', te: 'మధ్యాహ్నం (12:00 PM – 4:00 PM)', en: 'Afternoon (12:00 PM – 4:00 PM)'},
  {id: 'evening', te: 'సాయంత్రం (4:00 PM – 8:00 PM)', en: 'Evening (4:00 PM – 8:00 PM)'},
];

export const SERVICES: ServiceItem[] = [
  {
    id: 'courier',
    te: 'కొరియర్ & పార్సల్ డెలివరీ',
    en: 'Courier & Parcel Delivery',
    descTe: 'హైదరాబాద్ అంతటా సేమ్-డే పికప్ & డోర్-టు-డోర్ డెలివరీ',
    descEn: 'Same-day point-to-point pickup & drop across Hyderabad',
    etaTe: '30 నిమిషాల్లో పికప్',
    etaEn: 'Pickup in 30 mins',
    type: 'courier',
  },
  {
    id: 'spot_bike_ride',
    te: 'స్పాట్ బైక్ రైడ్',
    en: 'Spot Bike Ride',
    descTe: 'లైవ్ లొకేషన్ నుండి డైరెక్ట్ బైక్ రైడ్ బుకింగ్',
    descEn: 'Direct bike ride booking from live GPS location',
    etaTe: '5–10 నిమిషాల్లో పికప్',
    etaEn: 'Pickup in 5–10 mins',
    type: 'courier',
  },
  {
    id: 'elec',
    te: 'ఎలక్ట్రీషియన్',
    en: 'Electrician',
    descTe: 'స్విచ్ బోర్డులు, ఫ్యాన్, వైరింగ్ & ఎంసీబీ రిపేర్లు',
    descEn: 'Switchboards, ceiling fans, wiring & MCB repairs',
    etaTe: '45–60 నిమిషాల్లో విజిట్',
    etaEn: 'Visit in 45–60 mins',
    type: 'service',
  },
  {
    id: 'plumb',
    te: 'ప్లంబర్',
    en: 'Plumber',
    descTe: 'ట్యాప్ లీకేజ్, పైప్ ఫిట్టింగ్, బాత్రూమ్ & సింక్ పనులు',
    descEn: 'Tap leaks, pipe fittings, bathroom & sink repairs',
    etaTe: '45–60 నిమిషాల్లో విజిట్',
    etaEn: 'Visit in 45–60 mins',
    type: 'service',
  },
  {
    id: 'ac',
    te: 'ఏసీ రిపేర్ & సర్వీస్',
    en: 'AC Repair & Service',
    descTe: 'స్ప్లిట్/విండో ఏసీ జెట్ సర్వీస్, గ్యాస్ చెక్ & ఇన్‌స్టాలేషన్',
    descEn: 'Split/Window AC foam jet service, gas check & installation',
    etaTe: 'అదే రోజు టెక్నీషియన్ విజిట్',
    etaEn: 'Same-day technician visit',
    type: 'service',
  },
  {
    id: 'carp',
    te: 'కార్పెంటర్',
    en: 'Carpenter',
    descTe: 'తలుపు తాళాలు, కీలు, ఫర్నిచర్ & కబోర్డ్ రిపేర్లు',
    descEn: 'Door locks, hinges, furniture assembly & cupboard repairs',
    etaTe: 'అదే రోజు విజిట్',
    etaEn: 'Same-day visit',
    type: 'service',
  },
  {
    id: 'wash',
    te: 'వాషింగ్ మెషీన్ రిపేర్',
    en: 'Washing Machine Repair',
    descTe: 'టాప్ లోడ్ & ఫ్రంట్ లోడ్ డ్రమ్, డ్రైన్ & మోటార్ సర్వీస్',
    descEn: 'Top-load & front-load drum, drain & motor diagnostics',
    etaTe: 'అదే రోజు టెక్నీషియన్ విజిట్',
    etaEn: 'Same-day technician visit',
    type: 'service',
  },
  {
    id: 'physio',
    te: 'ఫిజియోథెరపీ డాక్టర్ (Physiotherapy Doctor)',
    en: 'Physiotherapy Doctor',
    descTe: 'ఇంటి వద్దకే వచ్చి ఫిజియోథెరపీ చికిత్స అందించే నిపుణులు',
    descEn: 'Home-visit physiotherapy specialists for pain relief and rehabilitation',
    etaTe: 'అదే రోజు హోమ్ విజిట్',
    etaEn: 'Same-day home visit',
    type: 'service',
  },
  {
    id: 'beauty',
    te: 'బ్యూటిషన్ & హెయిర్ సెలూన్ బాయ్ (Beauty & Salon)',
    en: 'Beauty & Salon Services',
    descTe: 'ఇంటి వద్దే బ్యూటీ మరియు హెయిర్ కేర్ సర్వీసులు',
    descEn: 'Doorstep beauty, grooming, and hair salon services',
    etaTe: '60 నిమిషాల్లో విజిట్',
    etaEn: 'Visit in 60 mins',
    type: 'service',
  },
  {
    id: 'dryclean',
    te: 'డ్రై క్లీనింగ్ టెక్నీషియన్ (Dry Cleaning Service)',
    en: 'Dry Cleaning Service',
    descTe: 'బట్టల డ్రై క్లీనింగ్ పికప్ మరియు డెలివరీ',
    descEn: 'Garment dry cleaning pickup and doorstep delivery',
    etaTe: '30 నిమిషాల్లో పికప్',
    etaEn: 'Pickup in 30 mins',
    type: 'service',
  },
  {
    id: 'tuition',
    te: 'ట్యూషన్ టీచర్ (Home Tuition Teacher)',
    en: 'Home Tuition Teacher',
    descTe: 'విద్యార్థుల కోసం గృహ ఆధారిత ట్యూషన్ సేవలు',
    descEn: 'Personalized home-based tuition teachers for school students',
    etaTe: 'అదే రోజు డెమో విజిట్',
    etaEn: 'Same-day demo visit',
    type: 'service',
  },
  {
    id: 'carwash',
    te: 'కార్ వాషింగ్ బాయ్ (Car Washing Service)',
    en: 'Car Washing Service',
    descTe: 'ఇంటి వద్దే కార్ వాషింగ్ మరియు క్లీనింగ్',
    descEn: 'Doorstep car washing, foam wash, and interior cleaning',
    etaTe: '45–60 నిమిషాల్లో విజిట్',
    etaEn: 'Visit in 45–60 mins',
    type: 'service',
  },
  {
    id: 'earthmoving',
    te: 'ఎర్త్ మూవింగ్ టెక్నీషియన్ (Earth Moving Machinery)',
    en: 'Earth Moving Machinery',
    descTe: 'జెసిబి మరియు ఇతర ఎర్త్ మూవింగ్ వెహికల్స్ సేవలు',
    descEn: 'JCB and heavy earth-moving machinery operators and site support',
    etaTe: 'అదే రోజు సైట్ విజిట్',
    etaEn: 'Same-day site dispatch',
    type: 'service',
  },
  {
    id: 'welding',
    te: 'వెల్డింగ్ మాన్ (Welding Technician)',
    en: 'Welding Technician',
    descTe: 'ఇంటి వద్దే వెల్డింగ్ మరియు ఫ్యాబ్రికేషన్ పనులు',
    descEn: 'On-site gate, grill welding, and custom fabrication repairs',
    etaTe: '60 నిమిషాల్లో విజిట్',
    etaEn: 'Visit in 60 mins',
    type: 'service',
  },
  {
    id: 'carmech',
    te: 'కార్ మెకానిక్ (Car Mechanic)',
    en: 'Car Mechanic',
    descTe: 'ఎమర్జెన్సీ కార్ రిపేర్ మరియు ఆన్-సైట్ సర్వీసెస్',
    descEn: 'Emergency car breakdown repair and on-site diagnostics',
    etaTe: '30–45 నిమిషాల్లో విజిట్',
    etaEn: 'Visit in 30–45 mins',
    type: 'service',
  },
  {
    id: 'cctv',
    te: 'సీసీ కెమెరా టెక్నీషియన్ (CCTV Camera Technician)',
    en: 'CCTV Camera Technician',
    descTe: 'సీసీ కెమెరాల ఇన్‌స్టాలేషన్ మరియు రిపేర్',
    descEn: 'CCTV camera installation, DVR configuration, and repair',
    etaTe: 'అదే రోజు టెక్నీషియన్ విజిట్',
    etaEn: 'Same-day technician visit',
    type: 'service',
  },
  {
    id: 'driver',
    te: 'టెంపరరీ / ఆన్-డిమాండ్ డ్రైవర్ (Temporary Driver)',
    en: 'Temporary Driver',
    descTe: 'మీ కార్ డ్రైవింగ్ కోసం అనుభవజ్ఞులైన డ్రైవర్లు',
    descEn: 'Experienced temporary and on-demand drivers for your car',
    etaTe: '30–45 నిమిషాల్లో రిపోర్ట్',
    etaEn: 'Arrival in 30–45 mins',
    type: 'service',
  },
  {
    id: 'tech_home_water_tank_cleaning',
    te: 'హోమ్ వాటర్ ట్యాంక్ క్లీనింగ్ టెక్నీషియన్',
    en: 'Home Water Tank Cleaning Technician',
    descTe: 'ఇంటి ఓవర్‌హెడ్ & సంప్ వాటర్ ట్యాంక్ పూర్తి స్థాయి క్లీనింగ్ మరియు శానిటైజేషన్',
    descEn: 'Complete overhead & sump water tank cleaning and sanitization',
    etaTe: 'అదే రోజు టెక్నీషియన్ విజిట్',
    etaEn: 'Same-day technician visit',
    type: 'service',
  },
  {
    id: 'home_blood_sample',
    te: 'ఇంటి వద్దే బ్లడ్ శాంపిల్ కలెక్షన్',
    en: 'Home blood sample collection',
    descTe: 'డోర్‌స్టెప్ శాంపిల్ పికప్ · సర్టిఫైడ్ ల్యాబ్ పార్టనర్',
    descEn: 'Doorstep sample pickup · Certified lab partner',
    etaTe: 'అదే రోజు ఫ్లెబోటమిస్ట్ విజిట్',
    etaEn: 'Same-day phlebotomist visit',
    type: 'service',
  },
];

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: '',
  phone: '',
  email: '',
  defaultLocality: '',
};

export const DEFAULT_ADDRESSES: SavedAddress[] = [];

export const TECH_SERVICE_ORDER: string[] = [
  'elec',
  'plumb',
  'ac',
  'carp',
  'wash',
  'physio',
  'beauty',
  'dryclean',
  'tuition',
  'carwash',
  'earthmoving',
  'welding',
  'carmech',
  'cctv',
  'driver',
  'tech_home_water_tank_cleaning',
  'home_blood_sample',
];

export interface MenuDeliveryItem {
  id: string;
  en: string;
  te: string;
  icon: LucideIcon;
  toneClass: string;
}

export const MENU_DELIVERY_ITEMS: MenuDeliveryItem[] = [
  {id: 'vegetables', en: 'Fresh Vegetables', te: 'కూరగాయలు', icon: Carrot, toneClass: 'bg-emerald-50 text-emerald-700 border-emerald-200/80'},
  {id: 'fruits', en: 'Fruits', te: 'ఫ్రూట్స్', icon: Apple, toneClass: 'bg-rose-50 text-rose-600 border-rose-200/80'},
  {id: 'supermarket', en: 'Supermarket Items', te: 'సూపర్ మార్కెట్ ఐటమ్స్', icon: ShoppingBasket, toneClass: 'bg-blue-50 text-blue-700 border-blue-200/80'},
  {id: 'medicines', en: 'Medicines', te: 'మెడిసిన్స్', icon: Pill, toneClass: 'bg-teal-50 text-teal-700 border-teal-200/80'},
  {id: 'coconut', en: 'Chilled Coconut Water', te: 'చల్లని కొబ్బరినీళ్లు', icon: GlassWater, toneClass: 'bg-cyan-50 text-cyan-700 border-cyan-200/80'},
  {id: 'tiffins', en: 'Tiffins & Lunch', te: 'టిఫిన్స్ & లంచ్', icon: UtensilsCrossed, toneClass: 'bg-orange-50 text-orange-700 border-orange-200/80'},
  {id: 'snacks', en: 'Snacks', te: 'స్నాక్స్', icon: Cookie, toneClass: 'bg-amber-50 text-amber-700 border-amber-200/80'},
  {id: 'jowar', en: 'Jowar Rotis', te: 'జొన్న రొట్టెలు', icon: Wheat, toneClass: 'bg-yellow-50 text-amber-800 border-amber-200/80'},
  {id: 'icecreams', en: 'Ice Creams', te: 'ఐస్ క్రీమ్స్', icon: IceCreamCone, toneClass: 'bg-pink-50 text-pink-600 border-pink-200/80'},
  {id: 'millet', en: 'Millet Tiffins', te: 'చిరుధాన్యాల టిఫిన్స్', icon: Sprout, toneClass: 'bg-lime-50 text-lime-700 border-lime-200/80'},
  {id: 'pindivantalu', en: 'Telangana Pindi Vantalu', te: 'తెలంగాణ పిండి వంటలు', icon: ChefHat, toneClass: 'bg-orange-50 text-amber-700 border-amber-200/80'},
  {id: 'burgerpizza', en: 'Burger & Pizza', te: 'బర్గర్ & పిజ్జా', icon: Pizza, toneClass: 'bg-red-50 text-red-600 border-red-200/80'},
  {id: 'dryfruits', en: 'Dry Fruits', te: 'డ్రై ఫ్రూట్స్', icon: Sparkles, toneClass: 'bg-amber-50 text-amber-700 border-amber-200/80'},
  {id: 'meatfish', en: 'Mutton, Chicken & Fish', te: 'మటన్, చికెన్ & ఫిష్', icon: Drumstick, toneClass: 'bg-rose-50 text-rose-700 border-rose-200/80'},
  {id: 'clothes', en: 'Clothes & Garments', te: 'బట్టలు', icon: Shirt, toneClass: 'bg-indigo-50 text-indigo-700 border-indigo-200/80'},
  {id: 'phoneacc', en: 'Cell Phone Accessories', te: 'సెల్ ఫోన్ యాక్సెసరీస్', icon: Smartphone, toneClass: 'bg-sky-50 text-sky-700 border-sky-200/80'},
  {id: 'autoitems', en: 'Automobile Items', te: 'ఆటోమొబైల్ ఐటమ్స్', icon: Car, toneClass: 'bg-slate-100 text-slate-700 border-slate-200'},
  {id: 'gifts', en: 'Gift Items', te: 'గిఫ్ట్ ఐటమ్స్', icon: Gift, toneClass: 'bg-violet-50 text-violet-700 border-violet-200/80'},
];

export const MENU_TECH_SERVICES: ServiceItem[] = [
  {id: 'driver', en: 'Car Temporary Driver', te: 'కార్ టెంపరరీ డ్రైవర్', descTe: 'అనుభవజ్ఞులైన తాత్కాలిక కార్ డ్రైవర్లు', descEn: 'Experienced temporary car drivers on demand', etaTe: '30–45 నిమిషాల్లో రిపోర్ట్', etaEn: 'Arrival in 30–45 mins', type: 'service'},
  {id: 'carp', en: 'Carpenter', te: 'కార్పెంటర్', descTe: 'తలుపులు, తాళాలు, ఫర్నిచర్ & కబోర్డ్ రిపేర్లు', descEn: 'Doors, locks, furniture & cupboard repairs', etaTe: 'అదే రోజు విజిట్', etaEn: 'Same-day visit', type: 'service'},
  {id: 'physio', en: 'Physiotherapy Doctor', te: 'ఫిజియోథెరపీ డాక్టర్', descTe: 'ఇంటి వద్దకే వచ్చి ఫిజియోథెరపీ చికిత్స', descEn: 'Doorstep physiotherapy & pain rehabilitation', etaTe: 'అదే రోజు హోమ్ విజిట్', etaEn: 'Same-day home visit', type: 'service'},
  {id: 'wash', en: 'Washing Machine Repair', te: 'వాషింగ్ మెషీన్ రిపేర్', descTe: 'టాప్ & ఫ్రంట్ లోడ్ వాషింగ్ మెషీన్ సర్వీస్', descEn: 'Top & front-load drum, drain & motor repair', etaTe: 'అదే రోజు విజిట్', etaEn: 'Same-day visit', type: 'service'},
  {id: 'beauty', en: 'Beautician (Female)', te: 'బ్యూటీషియన్ (లేడీస్)', descTe: 'మహిళల కోసం ఇంటి వద్దే బ్యూటీ & హెయిర్ కేర్', descEn: 'Home beauty & salon care for women', etaTe: '60 నిమిషాల్లో విజిట్', etaEn: 'Visit in 60 mins', type: 'service'},
  {id: 'appliance', en: 'Home Appliances Technician', te: 'హోమ్ అప్లయెన్సెస్ టెక్నీషియన్', descTe: 'మైక్రోవేవ్, టీవీ, గీజర్ & హోమ్ అప్లయెన్స్ రిపేర్లు', descEn: 'Microwave, TV, geyser & appliance repair', etaTe: 'అదే రోజు విజిట్', etaEn: 'Same-day visit', type: 'service'},
  {id: 'elec', en: 'Electrician', te: 'ఎలక్ట్రిషన్', descTe: 'వైరింగ్, ఫ్యాన్, స్విచ్ బోర్డ్ & ఎంసీబీ రిపేర్', descEn: 'Wiring, fan, switchboard & MCB repairs', etaTe: '45–60 నిమిషాల్లో విజిట్', etaEn: 'Visit in 45–60 mins', type: 'service'},
  {id: 'plumb', en: 'Plumber', te: 'ప్లంబర్', descTe: 'ట్యాప్ లీకేజ్, పైప్ ఫిట్టింగ్ & బాత్రూమ్ పనులు', descEn: 'Tap leaks, pipe fitting & bathroom repairs', etaTe: '45–60 నిమిషాల్లో విజిట్', etaEn: 'Visit in 45–60 mins', type: 'service'},
  {id: 'sofa', en: 'Sofa Repair', te: 'సోఫా రిపేర్', descTe: 'సోఫా కుషన్, ఫోమ్ & అప్‌హోల్స్టరీ రిపేర్', descEn: 'Sofa cushion, spring & upholstery repair', etaTe: 'అదే రోజు విజిట్', etaEn: 'Same-day visit', type: 'service'},
  {id: 'earthmoving', en: 'Earth Movers / JCB', te: 'ఎర్త్ మూవర్', descTe: 'జెసిబి & ఎర్త్ మూవింగ్ మెషినరీ సేవలు', descEn: 'JCB & heavy earth-moving machinery support', etaTe: 'అదే రోజు సైట్ విజిట్', etaEn: 'Same-day dispatch', type: 'service'},
  {id: 'hairsalon', en: 'Hair Salon Boy', te: 'హెయిర్ సెలూన్', descTe: 'ఇంటి వద్దే హెయిర్ కట్ & గ్రూమింగ్ సేవ', descEn: 'Doorstep haircut & men grooming specialist', etaTe: '45–60 నిమిషాల్లో విజిట్', etaEn: 'Visit in 45–60 mins', type: 'service'},
  {id: 'dryclean', en: 'Dry Cleaning Pickup/Boy', te: 'డ్రై క్లీనింగ్', descTe: 'బట్టల డ్రై క్లీనింగ్ పికప్ & డెలివరీ', descEn: 'Garment dry cleaning pickup & drop', etaTe: '30 నిమిషాల్లో పికప్', etaEn: 'Pickup in 30 mins', type: 'service'},
  {id: 'tuition', en: 'Home Tuition Teacher', te: 'ట్యూషన్ టీచర్', descTe: 'విద్యార్థుల కోసం హోమ్ ట్యూషన్ సేవలు', descEn: 'One-on-one home tuition for school students', etaTe: 'అదే రోజు డెమో విజిట్', etaEn: 'Same-day demo visit', type: 'service'},
  {id: 'carwash', en: 'Car Washing Technician', te: 'కార్ వాషింగ్ టెక్నీషియన్', descTe: 'ఇంటి వద్దే ఫోమ్ వాష్ & ఇంటీరియర్ క్లీనింగ్', descEn: 'Doorstep car foam wash & interior cleaning', etaTe: '45–60 నిమిషాల్లో విజిట్', etaEn: 'Visit in 45–60 mins', type: 'service'},
  {id: 'carmech', en: 'Car Mechanic', te: 'కార్ మెకానిక్', descTe: 'ఎమర్జెన్సీ కార్ రిపేర్ & ఆన్-సైట్ చెక్', descEn: 'Emergency breakdown & on-site car repair', etaTe: '30–45 నిమిషాల్లో విజిట్', etaEn: 'Visit in 30–45 mins', type: 'service'},
  {id: 'bikemech', en: 'Bike Mechanic', te: 'బైక్ మెకానిక్', descTe: 'టూ-వీలర్ పంక్చర్, సర్వీస్ & బ్రేక్‌డౌన్ రిపేర్', descEn: 'Two-wheeler puncture, servicing & breakdown fix', etaTe: '30 నిమిషాల్లో విజిట్', etaEn: 'Visit in 30 mins', type: 'service'},
  {id: 'ac', en: 'AC Repair Technician', te: 'ఏసీ రిపేర్ టెక్నీషియన్', descTe: 'ఏసీ జెట్ సర్వీస్, గ్యాస్ చెక్ & ఇన్‌స్టాలేషన్', descEn: 'AC jet service, gas refill & installation', etaTe: 'అదే రోజు విజిట్', etaEn: 'Same-day technician visit', type: 'service'},
  {id: 'fridgepurifier', en: 'Fridge & Water Purifier Technician', te: 'ఫ్రిడ్జ్ & వాటర్ ప్యూరిఫైయర్ టెక్నీషియన్', descTe: 'రిఫ్రిజిరేటర్ కూలింగ్ & ఆర్వో వాటర్ ప్యూరిఫైయర్ సర్వీస్', descEn: 'Fridge cooling & RO water purifier repair', etaTe: 'అదే రోజు విజిట్', etaEn: 'Same-day technician visit', type: 'service'},
  {id: 'welding', en: 'Welding Man', te: 'వెల్డింగ్ మ్యాన్', descTe: 'ఇంటి వద్దే గేట్, గ్రిల్ & ఫ్యాబ్రికేషన్ వెల్డింగ్', descEn: 'On-site gate, grill & fabrication welding', etaTe: '60 నిమిషాల్లో విజిట్', etaEn: 'Visit in 60 mins', type: 'service'},
  {id: 'autoads', en: 'Auto Ads Branding', te: 'ఆటో యాడ్స్ బ్రాండింగ్', descTe: 'హైదరాబాద్ ఆటో రిక్షాలపై వ్యాపార ప్రకటనల బ్రాండింగ్', descEn: 'Local business promotion & auto-rickshaw branding', etaTe: 'అదే రోజు కన్సల్టేషన్', etaEn: 'Same-day setup visit', type: 'service'},
  {id: 'cctv', en: 'CCTV Camera Technician', te: 'సీసీ కెమెరా టెక్నీషియన్', descTe: 'సీసీ కెమెరాల ఇన్‌స్టాలేషన్ & డీవీఆర్ రిపేర్', descEn: 'CCTV installation, wiring & DVR support', etaTe: 'అదే రోజు విజిట్', etaEn: 'Same-day technician visit', type: 'service'},
  {id: 'tech_home_water_tank_cleaning', en: 'Home Water Tank Cleaning Technician', te: 'హోమ్ వాటర్ ట్యాంక్ క్లీనింగ్ టెక్నీషియన్', descTe: 'ఇంటి ఓవర్‌హెడ్ & సంప్ వాటర్ ట్యాంక్ క్లీనింగ్ & శానిటైజేషన్', descEn: 'Overhead & sump water tank cleaning and sanitization', etaTe: 'అదే రోజు విజిట్', etaEn: 'Same-day technician visit', type: 'service'},
  {id: 'home_blood_sample', en: 'Home blood sample collection', te: 'ఇంటి వద్దే బ్లడ్ శాంపిల్ కలెక్షన్', descTe: 'డోర్‌స్టెప్ శాంపిల్ పికప్ · సర్టిఫైడ్ ల్యాబ్ పార్టనర్', descEn: 'Doorstep sample pickup · Certified lab partner', etaTe: 'అదే రోజు ఫ్లెబోటమిస్ట్ విజిట్', etaEn: 'Same-day phlebotomist visit', type: 'service'},
];

export interface TechnicianServiceOption {
  id: string;
  key: string;
  titleEn: string;
  titleTe: string;
  category: 'home_services';
  bookingFeeInr: number;
  payoutTarget: 'company';
  active: boolean;
}

export const HOME_WATER_TANK_CLEANING_TECHNICIAN: TechnicianServiceOption = {
  id: 'tech_home_water_tank_cleaning',
  key: 'home_water_tank_cleaning_technician',
  titleEn: 'Home Water Tank Cleaning Technician',
  titleTe: 'హోమ్ వాటర్ ట్యాంక్ క్లీనింగ్ టెక్నీషియన్',
  category: 'home_services',
  bookingFeeInr: 199,
  payoutTarget: 'company',
  active: true,
};

export function appendWaterTankTechnician<T extends {id?: string; key?: string}>(
  existingOptions: T[]
): Array<T | TechnicianServiceOption> {
  const alreadyExists = existingOptions.some(
    (item) =>
      item.id === HOME_WATER_TANK_CLEANING_TECHNICIAN.id ||
      item.key === HOME_WATER_TANK_CLEANING_TECHNICIAN.key
  );
  if (alreadyExists) return existingOptions;
  return [...existingOptions, HOME_WATER_TANK_CLEANING_TECHNICIAN];
}

export const RATING_LABELS = {
  te: {
    1: 'చాలా అసంతృప్తిగా ఉంది 😞',
    2: 'బాగోలేదు 😕',
    3: 'పర్వాలేదు 🙂',
    4: 'చాలా బాగుంది 😊',
    5: 'అద్భుతం! ఎక్సలెంట్ 🌟',
  },
  en: {
    1: 'Very Dissatisfied 😞',
    2: 'Needs Improvement 😕',
    3: 'Okay 🙂',
    4: 'Very Good 😊',
    5: 'Awesome! Excellent 🌟',
  },
} as const;

export const RATING_TAGS: {te: string; en: string}[] = [
  {te: 'సమయానికి వచ్చారు', en: 'On Time'},
  {te: 'మంచి ప్రవర్తన', en: 'Polite Behavior'},
  {te: 'సురక్షిత డెలివరీ', en: 'Safe Delivery'},
];

export const MENU_TECH_ICONS: Record<string, LucideIcon> = {
  elec: Zap,
  plumb: Droplets,
  ac: Snowflake,
  carp: Hammer,
  wash: WashingMachine,
  physio: Stethoscope,
  beauty: Scissors,
  hairsalon: Scissors,
  dryclean: Shirt,
  tuition: GraduationCap,
  carwash: Car,
  earthmoving: Wrench,
  welding: Flame,
  carmech: Wrench,
  bikemech: Wrench,
  cctv: Camera,
  driver: Car,
  sofa: Armchair,
  appliance: Wrench,
  fridgepurifier: Refrigerator,
  autoads: Megaphone,
  courier: Package,
  tech_home_water_tank_cleaning: Droplets,
  home_blood_sample: TestTube2,
};

export function calculateCourierFare(distanceKm: number, _mode: string = 'SpotDelivery'): number {
  if (!Number.isFinite(distanceKm) || distanceKm <= 3) return 30;
  return 30 + Math.ceil(distanceKm - 3) * 8;
}

export function calculateBikeRideFare(distanceKm: number): number {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0) return 30;
  const normalizedKm = Math.round(distanceKm * 10) / 10;
  if (normalizedKm <= 3) return 30;
  const extraStartedKm = Math.ceil(Number((normalizedKm - 3).toFixed(2)));
  return 30 + extraStartedKm * 10;
}

export const AUTO_DELIVERY_BASE_FARE = 250;
export const AUTO_DELIVERY_INCLUDED_KM = 3;
export const AUTO_DELIVERY_PER_KM_RATE = 22;
export const AUTO_DELIVERY_HELPER_CHARGE = 150;
export const AUTO_DELIVERY_DEFAULT_DISTANCE_KM = 5;

export const AUTO_DELIVERY_CATEGORIES: readonly {id: string; en: string; te: string}[] = [
  {id: 'home_shifting', en: 'Home Shifting', te: 'ఇల్లు షిఫ్టింగ్'},
  {id: 'furniture', en: 'Furniture', te: 'ఫర్నిచర్'},
  {id: 'appliances', en: 'Appliances', te: 'ఉపకరణాలు'},
  {id: 'groceries_stock', en: 'Groceries / Stock', te: 'కిరాణా / స్టాక్'},
  {id: 'hardware', en: 'Hardware / Material', te: 'హార్డ్‌వేర్ / నిర్మాణం'},
  {id: 'boxes_luggage', en: 'Boxes / Luggage', te: 'బాక్సులు / లగేజ్'},
  {id: 'other', en: 'Other', te: 'ఇతరం'},
] as const;

export const AUTO_DELIVERY_LOAD_SIZES: readonly {
  id: 'small' | 'medium' | 'full';
  labelEn: string;
  labelTe: string;
  weightEn: string;
  weightTe: string;
  surcharge: number;
}[] = [
  {
    id: 'small',
    labelEn: 'Small Trolley',
    labelTe: 'చిన్న ట్రాలీ',
    weightEn: 'Up to 150 kg',
    weightTe: '150 కిలోల వరకు',
    surcharge: 0,
  },
  {
    id: 'medium',
    labelEn: 'Medium Trolley',
    labelTe: 'మధ్యస్థ ట్రాలీ',
    weightEn: '150–350 kg',
    weightTe: '150–350 కిలోలు',
    surcharge: 100,
  },
  {
    id: 'full',
    labelEn: 'Big Truck',
    labelTe: 'పెద్ద ట్రక్',
    weightEn: '350–500+ kg',
    weightTe: '350–500+ కిలోలు',
    surcharge: 200,
  },
] as const;

export function calculateAutoDeliveryFare(params: {
  distanceKm: number;
  loadSize: 'small' | 'medium' | 'full';
  helperNeeded: boolean;
  extraHours?: number;
  isEstimatedDistance?: boolean;
  routeSource?: 'osrm' | 'haversine' | 'default';
  rateCard?: {
    smallTrolley: {
      baseFare: number;
      baseKm: number;
      perKm: number;
      extraCharge: number;
      extraPerHour?: number;
    };
    bigTruck: {
      baseFare: number;
      baseKm: number;
      perKm: number;
      extraCharge: number;
      extraPerHour?: number;
    };
  };
}) {
  const safeKm =
    Number.isFinite(params.distanceKm) && params.distanceKm > 0
      ? Math.max(1, Math.min(1500, Math.round(params.distanceKm * 10) / 10))
      : AUTO_DELIVERY_DEFAULT_DISTANCE_KM;
  const safeHours =
    typeof params.extraHours === 'number' && Number.isFinite(params.extraHours)
      ? Math.max(0, Math.min(48, Math.round(params.extraHours * 2) / 2))
      : 0;
  const fallbackSmall = {
    baseFare: 150,
    baseKm: AUTO_DELIVERY_INCLUDED_KM,
    perKm: 18,
    extraCharge: 100,
    extraPerHour: 80,
  };
  const fallbackBig = {
    baseFare: 600,
    baseKm: 5,
    perKm: 35,
    extraCharge: 300,
    extraPerHour: 150,
  };
  const smallTier = params.rateCard?.smallTrolley ?? fallbackSmall;
  const bigTier = params.rateCard?.bigTruck ?? fallbackBig;
  const activeTier = params.loadSize === 'full' ? bigTier : smallTier;
  const extraPerHour =
    typeof activeTier.extraPerHour === 'number' && Number.isFinite(activeTier.extraPerHour)
      ? activeTier.extraPerHour
      : params.loadSize === 'full'
        ? fallbackBig.extraPerHour
        : fallbackSmall.extraPerHour;

  const extraKm =
    safeKm <= activeTier.baseKm
      ? 0
      : Math.ceil(Number((safeKm - activeTier.baseKm).toFixed(2)));
  const distanceCharge = extraKm * activeTier.perKm;
  const loadSurcharge = params.loadSize === 'medium' ? smallTier.extraCharge : 0;
  const helperCharge = params.helperNeeded ? activeTier.extraCharge : 0;
  const extraHourAmount = Math.round(safeHours * extraPerHour);
  const totalFare =
    activeTier.baseFare + distanceCharge + loadSurcharge + helperCharge + extraHourAmount;

  return {
    baseFare: activeTier.baseFare,
    baseKm: activeTier.baseKm,
    includedKm: activeTier.baseKm,
    distanceKm: safeKm,
    extraKm,
    perKmRate: activeTier.perKm,
    distanceCharge,
    loadSurcharge,
    helperCharge,
    extraHours: safeHours,
    extraPerHour,
    extraHourAmount,
    routeSource: params.routeSource,
    totalFare,
    isEstimatedDistance: Boolean(params.isEstimatedDistance),
  };
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(6371 * c * 10) / 10;
}

export function tryResolveLocalityCoord(input?: string): Coord | null {
  if (!input) return null;
  const coordMatch = input.match(/(-?\d{1,2}\.\d{3,8})\s*,\s*(-?\d{1,3}\.\d{3,8})/);
  if (coordMatch) {
    const lat = Number(coordMatch[1]);
    const lng = Number(coordMatch[2]);
    if (
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      lat >= 16 &&
      lat <= 19 &&
      lng >= 77 &&
      lng <= 80
    ) {
      return {lat, lng};
    }
  }
  const clean = input.trim().toLowerCase();
  if (!clean) return null;
  for (const [k, coord] of Object.entries(LOCALITY_COORDS)) {
    if (clean.includes(k.toLowerCase())) return coord;
  }
  for (const [k, coord] of Object.entries(EXTRA_LOCALITY_COORDS)) {
    if (clean.includes(k.toLowerCase())) return coord;
  }
  return null;
}

export function resolveLocalityCoord(input?: string): Coord {
  return tryResolveLocalityCoord(input) ?? DEFAULT_HYD_COORD;
}

export function generateOtp(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function buildDirectionsUrl(
  origin?: Coord | string,
  destination?: Coord | string,
  waypoints?: (Coord | string)[]
): string {
  const formatPoint = (pt: Coord | string) =>
    typeof pt === 'string' ? encodeURIComponent(pt) : `${pt.lat.toFixed(6)},${pt.lng.toFixed(6)}`;
  const params = ['api=1'];
  if (origin) params.push(`origin=${formatPoint(origin)}`);
  if (destination) params.push(`destination=${formatPoint(destination)}`);
  if (waypoints && waypoints.length > 0) {
    params.push(`waypoints=${waypoints.map(formatPoint).join('%7C')}`);
  }
  params.push('travelmode=driving');
  return `https://www.google.com/maps/dir/?${params.join('&')}`;
}

export function buildSearchUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lng.toFixed(6)}`;
}
