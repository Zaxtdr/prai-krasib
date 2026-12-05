export interface PersonalInput {
  fullName: string;
  birthDay: number; // 1..31
  birthMonth: number; // 1..12
  birthYearBE: number; // e.g. 2535
  drawDate: string; // YYYY-MM-DD (CE)
}

export interface DrawDayGuide {
  drawWeekdayName: string;
  lunarPhaseLabel: string;
  luckyColors: string[];
  avoidColor: string;
  outfitTip: string;
  luckyDirection: string;
  bestTime: string;
  actions: string[];
}

export interface DigitWeightEntry {
  digit: number;
  planetName: string;
  score: number;
  tier: 'core' | 'secondary' | 'neutral' | 'avoid';
}

export interface LotteryForecastResult {
  mode: 'personal' | 'random';
  displayName: string;
  drawDateLabel: string;
  firstPrize6: string; // Engine 1: 1 set of 6 digits
  frontThree: [string, string]; // Engine 2A: 2 sets of 3 digits
  backThree: [string, string]; // Engine 2B: 2 sets of 3 digits
  backTwo: [string, string]; // Engine 3: 2 sets of 2 digits
  coreDigits: number[]; // 3 primary lucky digits
  secondaryDigits: number[]; // 3 secondary weighted digits
  avoidDigit: number | null;
  digitWeights: DigitWeightEntry[];
  engineNotes: {
    firstPrize: string;
    threeDigit: string;
    twoDigit: string;
  };
  whisperQuote: string;
  summaryTitle: string;
  summaryMeta: string;
  explanation: string;
  keyReasons: { label: string; value: string }[];
  guide: DrawDayGuide;
  generatedAt: number;
}

export const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

const WEEKDAY_NAMES = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
const WEEKDAY_PLANET = [1, 2, 3, 4, 5, 6, 7];

// Classical clockwise Thai Taksa order: อา(1), จ(2), อ(3), พ(4), ส(7), พฤ(5), ราหู(8), ศ(6)
const TAKSA_RING = [1, 2, 3, 4, 7, 5, 8, 6];

interface PlanetInfo {
  digit: number;
  name: string;
  direction: string;
  colors: string[];
  outfitStyle: string;
  goodDeed: string;
}

const PLANETS: Record<number, PlanetInfo> = {
  1: {
    digit: 1,
    name: 'อาทิตย์',
    direction: 'ทิศตะวันออกเฉียงเหนือ',
    colors: ['แดงเบอร์กันดี', 'ส้มอิฐ', 'ครีมทอง'],
    outfitStyle: 'เสื้อผ้าโทนอบอุ่นเรียบหรู เพิ่มนาฬิกาหรือเครื่องประดับสีทองช่วยเสริมบารมีเปิดรับโชค',
    goodDeed: 'เติมน้ำมันตะเกียงหรือทำบุญค่าไฟส่องสว่างก่อนออกไปเสี่ยงโชค',
  },
  2: {
    digit: 2,
    name: 'จันทร์',
    direction: 'ทิศตะวันออก',
    colors: ['ขาวไข่มุก', 'เหลืองนวล', 'ครีมอ่อน'],
    outfitStyle: 'ชุดผ้าโปร่งสบายตาโทนสีอ่อนละมุน สะอาดเรียบร้อย เสริมเสน่ห์เมตตาจากคนรอบข้าง',
    goodDeed: 'ทำบุญถวายน้ำดื่มหรือแบ่งปันอาหารเพื่อเปิดทางโชคลาภคล่องมือ',
  },
  3: {
    digit: 3,
    name: 'อังคาร',
    direction: 'ทิศตะวันออกเฉียงใต้',
    colors: ['ชมพูหม่น', 'แดงทับทิม', 'ส้มโอรส'],
    outfitStyle: 'แต่งตัวคล่องแคล่วกระฉับกระเฉง โทนชมพูตุ่นหรือแดงเข้ม พกกระเป๋าสตางค์เรียบร้อยไม่รก',
    goodDeed: 'ทำบุญช่วยเหลือสัตว์จรจัดหรือบริจาคเวชภัณฑ์เสริมพลังโชคแบบฉับไว',
  },
  4: {
    digit: 4,
    name: 'พุธ',
    direction: 'ทิศใต้',
    colors: ['เขียวมรกต', 'เขียวมะกอก', 'ขาวสะอาด'],
    outfitStyle: 'ชุดสไตล์สมาร์ทแคชชวลโทนสีเขียวเหนี่ยวทรัพย์หรือขาวสะอาด ดูสดชื่นสบายตา',
    goodDeed: 'พูดจาเป็นมงคล ไม่บ่นเรื่องเงินก่อนซื้อสลาก และทำบุญด้วยหนังสือหรือสื่อความรู้',
  },
  5: {
    digit: 5,
    name: 'พฤหัสบดี',
    direction: 'ทิศตะวันตก',
    colors: ['ส้มอำพัน', 'เหลืองทอง', 'น้ำตาลคาราเมล'],
    outfitStyle: 'แต่งกายสุภาพเรียบง่าย โทนเอิร์ธโทนหรือส้มทอง ให้ความรู้สึกสงบและใจเย็นมีสติ',
    goodDeed: 'ไหว้พระสวดมนต์ตอนเช้าหรือขอพรผู้ใหญ่ในบ้านก่อนออกไปเลือกซื้อสลาก',
  },
  6: {
    digit: 6,
    name: 'ศุกร์',
    direction: 'ทิศเหนือ',
    colors: ['ฟ้าคราม', 'น้ำเงินไพลิน', 'ขาวฟ้า'],
    outfitStyle: 'ชุดโทนฟ้า–น้ำเงินสะอาดตา แต้มน้ำหอมกลิ่นสดชื่นเบาๆ ช่วยดึงดูดเสน่ห์และทรัพย์',
    goodDeed: 'จัดกระเป๋าสตางค์ให้เป็นระเบียบ และทำบุญด้วยดอกไม้หอมหรือของสวยงาม',
  },
  7: {
    digit: 7,
    name: 'เสาร์',
    direction: 'ทิศตะวันตกเฉียงใต้',
    colors: ['ม่วงพลัม', 'เทาเข้ม', 'น้ำเงินเข้ม'],
    outfitStyle: 'ชุดโทนเข้มขรึมมีสไตล์อย่างเทาเข้มหรือม่วงหม่น ตัดกับรองเท้าที่สะอาดเรียบร้อย',
    goodDeed: 'กวาดหน้าประตูบ้านและจัดรองเท้าให้เรียบร้อยเพื่อเปิดทางรับทรัพย์เข้าบ้าน',
  },
  8: {
    digit: 8,
    name: 'ราหู',
    direction: 'ทิศตะวันตกเฉียงเหนือ',
    colors: ['เทาควันบุหรี่', 'น้ำตาลโกโก้', 'ดำเรียบ'],
    outfitStyle: 'โทนสีเข้มสุภาพอย่างเทาเข้มหรือน้ำตาลโกโก้ เพิ่มลูกเล่นด้วยเครื่องประดับสีเงิน',
    goodDeed: 'ทำบุญช่วยเหลือผู้ทำงานกลางคืนหรือทำบุญด้วยของสีเข้ม และซื้อแบบปล่อยวางไม่ยึดติด',
  },
  9: {
    digit: 9,
    name: 'เกตุ',
    direction: 'ทิศเหนือหรือหน้าหิ้งพระ',
    colors: ['ทองอ่อน', 'เบจ', 'ขาวงาช้าง'],
    outfitStyle: 'ชุดเรียบสบายโทนสีเบจหรือขาวงาช้าง ให้ความรู้สึกโปร่งโล่งรับลางสังหรณ์ดี',
    goodDeed: 'ตั้งจิตสงบนิ่ง 5 นาทีตอนเช้า และเชื่อลางสังหรณ์แรกเมื่อเห็นเลขบนแผง',
  },
  0: {
    digit: 0,
    name: 'มฤตยู',
    direction: 'เดินเปลี่ยนเส้นทางใหม่ที่ไม่คุ้นเคย',
    colors: ['กรมท่า', 'เงินอ่อน', 'เทาสว่าง'],
    outfitStyle: 'แต่งตัวสไตล์เรียบโมเดิร์น ลองเปลี่ยนลุคหรือเครื่องประดับชิ้นเล็กๆ ให้ต่างจากวันปกติ',
    goodDeed: 'ลองซื้อสลากจากแผงใหม่หรือคนขายที่ไม่เคยซื้อมาก่อนเพื่อเปิดรับโชคเหนือคาด',
  },
};

// Traditional Thai Weekday Lucky Color Table (สีเสื้อมงคลประจำวันหวยออก — โชคลาภ / เสริมดวง / กาลกิณีวัน)
const DRAW_DAY_COLOR_TABLE: Record<
  number,
  {
    wealthColors: string[];
    supportColors: string[];
    avoidDayColor: string;
    styleNote: string;
    dayAction: string;
  }
> = {
  0: {
    // อาทิตย์
    wealthColors: ['เขียวเหนี่ยวทรัพย์', 'ดำสุภาพ'],
    supportColors: ['ชมพูตุ่น', 'ม่วงอ่อน'],
    avoidDayColor: 'ฟ้า–น้ำเงินสด',
    styleNote: 'งวดวันอาทิตย์เหมาะกับชุดโทนเขียวเหนี่ยวทรัพย์หรือดำเรียบหรู ตัดด้วยเครื่องประดับทองชิ้นเล็ก',
    dayAction: 'ก่อนเที่ยงวันอาทิตย์ให้รับแสงแดดอ่อนๆ หรือไหว้พระประจำบ้านแล้วค่อยเลือกซื้อสลาก',
  },
  1: {
    // จันทร์
    wealthColors: ['ส้มอำพัน', 'ม่วงพลัม'],
    supportColors: ['เขียวใบไม้', 'ครีมอ่อน'],
    avoidDayColor: 'แดงสด',
    styleNote: 'งวดวันจันทร์เด่นที่โทนส้มอุ่นหรือม่วงหม่น จับคู่กางเกงสีครีมหรือเทาอ่อนจะช่วยเปิดดวงเมตตา',
    dayAction: 'ยิ้มแย้มพูดคุยอย่างสุภาพกับคนขายสลาก วันจันทร์โชคมักมากับคำพูดและมิตรไมตรี',
  },
  2: {
    // อังคาร
    wealthColors: ['น้ำตาลทอง', 'เทาเข้ม'],
    supportColors: ['ส้มอิฐ', 'ดำสุภาพ'],
    avoidDayColor: 'เหลือง–ขาวล้วน',
    styleNote: 'งวดวันอังคารเน้นโทนเอิร์ธโทน น้ำตาลคาราเมล หรือเทาเข้ม แต่งตัวกระฉับกระเฉงคล่องตัว',
    dayAction: 'ตัดสินใจเลือกใบแรกที่สะดุดตาในวันอังคาร ไม่ควรเปลี่ยนใจกลับไปกลับมาหลายรอบ',
  },
  3: {
    // พุธ
    wealthColors: ['ฟ้าคราม', 'เทาควันบุหรี่'],
    supportColors: ['น้ำเงินกรมท่า', 'เหลืองนวล'],
    avoidDayColor: 'ชมพูสด',
    styleNote: 'งวดวันพุธเหมาะกับเสื้อเชิ้ตหรือชุดลำลองโทนฟ้าคราม น้ำเงิน หรือเทาสุภาพ สบายตาและคล่องมือ',
    dayAction: 'พกธนบัตรใบใหม่เรียบตึงไว้ในกระเป๋าสตางค์ และไม่ใช้จ่ายหงุดหงิดก่อนซื้อสลาก',
  },
  4: {
    // พฤหัสบดี
    wealthColors: ['แดงเบอร์กันดี', 'เหลืองทอง'],
    supportColors: ['ส้มอ่อน', 'เขียวมะกอก'],
    avoidDayColor: 'ม่วงเข้ม–ดำล้วน',
    styleNote: 'งวดวันพฤหัสบดีเสริมโชคด้วยโทนแดงตุ่น เหลืองนวล หรือเขียวมะกอก แต่งกายสุภาพเรียบร้อย',
    dayAction: 'ระลึกถึงคุณพ่อแม่หรือครูบาอาจารย์ตอนเช้า วันพฤหัสบดีผู้ใหญ่และสิ่งศักดิ์สิทธิ์หนุนโชคดีมาก',
  },
  5: {
    // ศุกร์
    wealthColors: ['ชมพูกลีบบัว', 'เขียวมรกต'],
    supportColors: ['เหลืองอ่อน', 'ส้มโอรส'],
    avoidDayColor: 'เทาดำหม่น',
    styleNote: 'งวดวันศุกร์เด่นเรื่องเสน่ห์รับทรัพย์ ใส่โทนชมพูละมุนหรือเขียวมรกต แต้มน้ำหอมกลิ่นสะอาดสดชื่น',
    dayAction: 'ทำอารมณ์ให้เบิกบาน ฟังเพลงสบายๆ ก่อนเสี่ยงโชค วันศุกร์พลังบวกดึงดูดลาภลอยได้ดี',
  },
  6: {
    // เสาร์
    wealthColors: ['น้ำเงินไพลิน', 'แดงเข้ม'],
    supportColors: ['ฟ้าหม่น', 'ทองแชมเปญ'],
    avoidDayColor: 'เขียวสด',
    styleNote: 'งวดวันเสาร์เหมาะกับโทนน้ำเงินไพลิน ฟ้าหม่น หรือแดงเข้ม ผ้ามีทรงชัดเจนดูมั่นคง',
    dayAction: 'จัดบ้านหรือโต๊ะทำงานให้โล่งก่อนออกไปข้างนอก และเลือกซื้อจากแผงที่ตั้งอยู่ในที่สว่างโปร่ง',
  },
};

interface ThaiZodiacSign {
  index: number;
  name: string;
  element: string;
  ruler: number;
  kadumpaRuler: number;
  puttaRuler: number;
  laphaRuler: number;
}

const THAI_ZODIAC_SIGNS: ThaiZodiacSign[] = [
  { index: 0, name: 'เมษ', element: 'ไฟ', ruler: 3, kadumpaRuler: 6, puttaRuler: 1, laphaRuler: 8 },
  { index: 1, name: 'พฤษภ', element: 'ดิน', ruler: 6, kadumpaRuler: 4, puttaRuler: 4, laphaRuler: 5 },
  { index: 2, name: 'เมถุน', element: 'ลม', ruler: 4, kadumpaRuler: 2, puttaRuler: 6, laphaRuler: 3 },
  { index: 3, name: 'กรกฎ', element: 'น้ำ', ruler: 2, kadumpaRuler: 1, puttaRuler: 3, laphaRuler: 6 },
  { index: 4, name: 'สิงห์', element: 'ไฟ', ruler: 1, kadumpaRuler: 4, puttaRuler: 5, laphaRuler: 4 },
  { index: 5, name: 'กันย์', element: 'ดิน', ruler: 4, kadumpaRuler: 6, puttaRuler: 7, laphaRuler: 2 },
  { index: 6, name: 'ตุลย์', element: 'ลม', ruler: 6, kadumpaRuler: 3, puttaRuler: 8, laphaRuler: 1 },
  { index: 7, name: 'พิจิก', element: 'น้ำ', ruler: 3, kadumpaRuler: 5, puttaRuler: 5, laphaRuler: 4 },
  { index: 8, name: 'ธนู', element: 'ไฟ', ruler: 5, kadumpaRuler: 7, puttaRuler: 3, laphaRuler: 6 },
  { index: 9, name: 'มังกร', element: 'ดิน', ruler: 7, kadumpaRuler: 8, puttaRuler: 6, laphaRuler: 3 },
  { index: 10, name: 'กุมภ์', element: 'ลม', ruler: 8, kadumpaRuler: 5, puttaRuler: 4, laphaRuler: 5 },
  { index: 11, name: 'มีน', element: 'น้ำ', ruler: 5, kadumpaRuler: 3, puttaRuler: 2, laphaRuler: 7 },
];

// Classical Thai planetary pair harmony bonus for Engine 3 (2-digit)
const PLANET_PAIR_BONUS: Record<string, { label: string; bonus: number }> = {
  '1-5': { label: 'คู่มิตรใหญ่', bonus: 18 },
  '2-4': { label: 'คู่มิตร', bonus: 15 },
  '3-6': { label: 'คู่มิตร', bonus: 15 },
  '7-8': { label: 'คู่มิตรใหญ่', bonus: 17 },
  '1-7': { label: 'คู่ธาตุไฟ', bonus: 13 },
  '2-5': { label: 'คู่ธาตุดิน', bonus: 15 },
  '3-8': { label: 'คู่ธาตุลม', bonus: 14 },
  '4-6': { label: 'คู่ธาตุน้ำ', bonus: 15 },
  '1-6': { label: 'คู่สมพล', bonus: 14 },
  '2-8': { label: 'คู่สมพล', bonus: 13 },
  '3-5': { label: 'คู่สมพล', bonus: 15 },
  '4-7': { label: 'คู่สมพล', bonus: 13 },
  '5-6': { label: 'คู่ทรัพย์คู่โชค', bonus: 18 },
  '5-9': { label: 'คู่สิ่งศักดิ์สิทธิ์', bonus: 17 },
  '6-9': { label: 'คู่เสน่ห์โชคลาภ', bonus: 15 },
  '4-5': { label: 'คู่ปัญญาโชค', bonus: 15 },
  '8-9': { label: 'คู่พลิกดวง', bonus: 16 },
  '2-6': { label: 'คู่เงินตรา', bonus: 15 },
  '1-9': { label: 'คู่นำโชค', bonus: 14 },
};

function getPairHarmony(a: number, b: number): { label: string; bonus: number } | null {
  const key = a <= b ? `${a}-${b}` : `${b}-${a}`;
  return PLANET_PAIR_BONUS[key] ?? null;
}

function getThaiZodiacSign(day: number, month: number): ThaiZodiacSign {
  const md = month * 100 + day;
  if (md >= 413 && md <= 513) return THAI_ZODIAC_SIGNS[0];
  if (md >= 514 && md <= 613) return THAI_ZODIAC_SIGNS[1];
  if (md >= 614 && md <= 714) return THAI_ZODIAC_SIGNS[2];
  if (md >= 715 && md <= 816) return THAI_ZODIAC_SIGNS[3];
  if (md >= 817 && md <= 916) return THAI_ZODIAC_SIGNS[4];
  if (md >= 917 && md <= 1016) return THAI_ZODIAC_SIGNS[5];
  if (md >= 1017 && md <= 1115) return THAI_ZODIAC_SIGNS[6];
  if (md >= 1116 && md <= 1215) return THAI_ZODIAC_SIGNS[7];
  if (md >= 1216 || md <= 113) return THAI_ZODIAC_SIGNS[8];
  if (md >= 114 && md <= 212) return THAI_ZODIAC_SIGNS[9];
  if (md >= 213 && md <= 313) return THAI_ZODIAC_SIGNS[10];
  return THAI_ZODIAC_SIGNS[11];
}

// =========================================================================
// REAL ASTRONOMICAL DRAW-DAY SKY TRANSITS (0 AI / 0 TOKENS — Pure Math)
// Computes Sidereal Lahiri positions for the exact draw date at 15:30 ICT
// =========================================================================
const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

function norm360(deg: number): number {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

function julianDay(year: number, month: number, day: number, utcHour: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + utcHour / 24 + B - 1524.5;
}

interface DrawDaySky {
  moonSign: ThaiZodiacSign;
  sunSign: ThaiZodiacSign;
  tithiNumber: number; // 1..15
  isWaxing: boolean; // ข้างขึ้น vs ข้างแรม
  lunarPhaseLabel: string;
  tithiDigit: number; // 1..9
  transitSignByPlanet: Record<number, number>; // digit -> signIndex (0..11)
}

function computeDrawDaySky(year: number, month: number, day: number): DrawDaySky {
  // 15:30 Thailand local time = 08:30 UTC
  const jd = julianDay(year, month, day, 8.5);
  const d = jd - 2451545.0;
  const ayanamsa = 23.8530556 + (d / 365.25) * 0.0139689;

  // Sun tropical
  const Ms = norm360(357.5291092 + 0.98560028 * d) * DEG2RAD;
  const Ls = norm360(280.46646 + 0.98564736 * d);
  const sunTrop = norm360(Ls + 1.9146 * Math.sin(Ms) + 0.02 * Math.sin(2 * Ms));

  // Moon tropical (truncated ELP2000)
  const Lm = norm360(218.3164477 + 13.17639648 * d);
  const Mm = norm360(134.9633964 + 13.06499295 * d) * DEG2RAD;
  const Dm = norm360(297.8501921 + 12.19074912 * d) * DEG2RAD;
  const moonTrop = norm360(
    Lm + 6.289 * Math.sin(Mm) + 1.274 * Math.sin(2 * Dm - Mm) + 0.658 * Math.sin(2 * Dm)
  );

  // Lunar Phase (ดิถีขึ้น/แรม)
  const phaseAngle = norm360(moonTrop - sunTrop);
  const tithiIdx = Math.floor(phaseAngle / 12); // 0..29
  const isWaxing = tithiIdx < 15;
  const tithiNumber = (tithiIdx % 15) + 1; // 1..15
  const lunarPhaseLabel = `${isWaxing ? 'ขึ้น' : 'แรม'} ${tithiNumber} ค่ำ`;
  const tithiDigit = ((tithiNumber - 1) % 9) + 1;

  // Fast & slow planets (mean sidereal longitudes for house transit detection)
  const mercurySid = norm360(252.25 + 4.09233445 * d - ayanamsa);
  const venusSid = norm360(181.98 + 1.60213034 * d - ayanamsa);
  const marsSid = norm360(355.43 + 0.52403295 * d - ayanamsa);
  const jupiterSid = norm360(34.35 + 0.08309121 * d - ayanamsa);
  const saturnSid = norm360(50.08 + 0.03345965 * d - ayanamsa);
  const rahuSid = norm360(125.04 - 0.05295376 * d - ayanamsa);
  const ketuSid = norm360(215.4 - 0.529808 * d);

  const sunSid = norm360(sunTrop - ayanamsa);
  const moonSid = norm360(moonTrop - ayanamsa);

  const toSign = (lon: number) => Math.floor(lon / 30) % 12;

  const transitSignByPlanet: Record<number, number> = {
    1: toSign(sunSid),
    2: toSign(moonSid),
    3: toSign(marsSid),
    4: toSign(mercurySid),
    5: toSign(jupiterSid),
    6: toSign(venusSid),
    7: toSign(saturnSid),
    8: toSign(rahuSid),
    9: toSign(ketuSid),
  };

  return {
    moonSign: THAI_ZODIAC_SIGNS[transitSignByPlanet[2]],
    sunSign: THAI_ZODIAC_SIGNS[transitSignByPlanet[1]],
    tithiNumber,
    isWaxing,
    lunarPhaseLabel,
    tithiDigit,
    transitSignByPlanet,
  };
}

// Authentic Thai Numerology mapping (เลขศาสตร์ไทย)
const THAI_NUMEROLOGY_MAP: Record<string, number> = {
  ก: 1, ด: 1, ถ: 1, ท: 1, ภ: 1, ฤ: 1, า: 1, ำ: 1, 'ุ': 1, '่': 1,
  ข: 2, ช: 2, ง: 2, บ: 2, ป: 2, เ: 2, แ: 2, 'ู': 2, '้': 2,
  ฆ: 3, ต: 3, ฒ: 3, ฑ: 3, '๋': 3,
  ค: 4, ธ: 4, ร: 4, ญ: 4, ษ: 4, โ: 4, ะ: 4, 'ิ': 4, 'ั': 4,
  ฉ: 5, ณ: 5, ฌ: 5, น: 5, ม: 5, ห: 5, ฎ: 5, ฮ: 5, ฬ: 5, 'ึ': 5,
  จ: 6, ล: 6, ว: 6, อ: 6, ใ: 6,
  ซ: 7, ศ: 7, ส: 7, 'ี': 7, 'ื': 7, '๊': 7,
  ย: 8, พ: 8, ฟ: 8, ผ: 8, ฝ: 8, '็': 8,
  ฏ: 9, ฐ: 9, ไ: 9, '์': 9,
};

function computeThaiNameNumerology(fullName: string): { total: number; rootDigit: number } {
  const cleaned = fullName.trim();
  let total = 0;
  for (const ch of cleaned) {
    if (THAI_NUMEROLOGY_MAP[ch]) {
      total += THAI_NUMEROLOGY_MAP[ch];
    } else if (/[a-zA-Z]/.test(ch)) {
      total += ((ch.toUpperCase().charCodeAt(0) - 65) % 9) + 1;
    }
  }
  if (total === 0) total = 15;
  let root = total;
  while (root > 9) {
    root = String(root)
      .split('')
      .reduce((acc, c) => acc + parseInt(c, 10), 0);
  }
  return { total, rootDigit: root };
}

function createSeededRng(seedStr: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getUpcomingThaiLotteryDraws(referenceDate = new Date()): { date: string; label: string }[] {
  const draws: { date: string; label: string }[] = [];
  const cursor = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  for (let i = 0; i < 95 && draws.length < 4; i++) {
    const d = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + i);
    const day = d.getDate();
    if (day === 1 || day === 16) {
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(day).padStart(2, '0');
      draws.push({
        date: `${yyyy}-${mm}-${dd}`,
        label: `${day} ${THAI_MONTHS_SHORT[d.getMonth()]} ${yyyy + 543}`,
      });
    }
  }
  return draws;
}

export function formatThaiDateLabel(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map((n) => parseInt(n, 10));
  if (!y || !m || !d) return dateStr;
  return `${d} ${THAI_MONTHS[(m - 1 + 12) % 12]} ${y + 543}`;
}

export function getDaysInMonth(month: number, yearBE: number): number {
  const yearCE = yearBE - 543;
  return new Date(yearCE, month, 0).getDate();
}

function getBestTimeWindow(drawWeekday: number, luckyDigit: number, tithiNumber: number): string {
  const windows = [
    '08:09 – 09:30 น. (ยามเช้าเปิดรับทรัพย์)',
    '09:39 – 11:00 น. (ยามราชาโชค)',
    '11:09 – 12:30 น. (ยามมหัทธโนฤกษ์)',
    '13:09 – 14:30 น. (ยามบ่ายโค้งรับโชค)',
  ];
  return windows[(drawWeekday + luckyDigit + tithiNumber) % windows.length];
}

// Shared Astrology Score Profile consumed by all 3 independent engines
interface SharedAstroScorePool {
  digitWeights: DigitWeightEntry[];
  coreDigits: number[]; // Top 3
  secondaryDigits: number[]; // Next 3
  neutralDigits: number[];
  avoidDigit: number | null;
  weightByDigit: Map<number, number>;
}

function buildSharedScorePool(
  rawScores: Map<number, number>,
  avoidDigit: number | null
): SharedAstroScorePool {
  const rankedAllowed = Array.from(rawScores.entries())
    .filter(([d]) => d !== avoidDigit)
    .sort((a, b) => b[1] - a[1] || a[0] - b[0]);

  const coreDigits = rankedAllowed.slice(0, 3).map(([d]) => d);
  const secondaryDigits = rankedAllowed.slice(3, 6).map(([d]) => d);
  const neutralDigits = rankedAllowed.slice(6).map(([d]) => d);

  const coreSet = new Set(coreDigits);
  const secSet = new Set(secondaryDigits);

  const weightByDigit = new Map<number, number>();
  const digitWeights: DigitWeightEntry[] = [];

  for (let d = 0; d <= 9; d++) {
    const score = rawScores.get(d) ?? 0;
    let tier: DigitWeightEntry['tier'] = 'neutral';
    let samplingWeight = 0.9;

    if (d === avoidDigit) {
      tier = 'avoid';
      samplingWeight = 0;
    } else if (coreSet.has(d)) {
      tier = 'core';
      const rankIdx = coreDigits.indexOf(d);
      samplingWeight = 4.1 - rankIdx * 0.4;
    } else if (secSet.has(d)) {
      tier = 'secondary';
      const rankIdx = secondaryDigits.indexOf(d);
      samplingWeight = 2.7 - rankIdx * 0.25;
    }

    weightByDigit.set(d, samplingWeight);
    digitWeights.push({
      digit: d,
      planetName: PLANETS[d].name,
      score,
      tier,
    });
  }

  return {
    digitWeights,
    coreDigits,
    secondaryDigits,
    neutralDigits,
    avoidDigit,
    weightByDigit,
  };
}

function sampleWeighted(
  candidates: { digit: number; weight: number }[],
  rng: () => number
): number {
  const filtered = candidates.filter((c) => c.weight > 0);
  const total = filtered.reduce((sum, c) => sum + c.weight, 0);
  if (total <= 0) return candidates[0]?.digit ?? 5;
  let roll = rng() * total;
  for (const c of filtered) {
    roll -= c.weight;
    if (roll <= 0) return c.digit;
  }
  return filtered[filtered.length - 1].digit;
}

/**
 * ENGINE 1: รางวัลที่ 1 (6 หลัก · 1 ชุด)
 */
function runFirstPrizeEngine(pool: SharedAstroScorePool, seed: string): string {
  const rng = createSeededRng(`${seed}|ENGINE_1_FIRST_PRIZE`);
  const allowed = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => d !== pool.avoidDigit);

  const tierMultipliers: Array<{ core: number; secondary: number; neutral: number }> = [
    { core: 1.5, secondary: 1.25, neutral: 0.55 },
    { core: 0.9, secondary: 1.7, neutral: 1.05 },
    { core: 0.75, secondary: 1.4, neutral: 1.45 },
    { core: 1.4, secondary: 1.35, neutral: 0.75 },
    { core: 1.1, secondary: 1.6, neutral: 0.85 },
    { core: 1.75, secondary: 1.1, neutral: 0.45 },
  ];

  const digits: number[] = [];
  const usageCount = new Map<number, number>();

  for (let pos = 0; pos < 6; pos++) {
    const mult = tierMultipliers[pos];
    const weighted = allowed.map((d) => {
      const base = pool.weightByDigit.get(d) ?? 0.9;
      const tier = pool.coreDigits.includes(d)
        ? 'core'
        : pool.secondaryDigits.includes(d)
          ? 'secondary'
          : 'neutral';
      const used = usageCount.get(d) ?? 0;
      const repeatPenalty = used === 0 ? 1 : used === 1 ? 0.3 : 0.05;
      const adjacentPenalty = pos > 0 && digits[pos - 1] === d ? 0.25 : 1;
      return {
        digit: d,
        weight: base * mult[tier] * repeatPenalty * adjacentPenalty,
      };
    });

    const picked = sampleWeighted(weighted, rng);
    digits.push(picked);
    usageCount.set(picked, (usageCount.get(picked) ?? 0) + 1);
  }

  return digits.join('');
}

/**
 * ENGINE 2: เลข 3 ตัว (เลขหน้า 3 ตัว 2 ชุด · เลขท้าย 3 ตัว 2 ชุด)
 */
function runThreeDigitEngine(
  pool: SharedAstroScorePool,
  firstPrize6: string,
  seed: string
): { frontThree: [string, string]; backThree: [string, string] } {
  const rng = createSeededRng(`${seed}|ENGINE_2_THREE_DIGIT`);
  const allowed = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => d !== pool.avoidDigit);

  const fpFront = firstPrize6.slice(0, 3);
  const fpBack = firstPrize6.slice(3, 6);
  const fpLast2 = firstPrize6.slice(4, 6);
  const usedTriads = new Set<string>([fpFront, fpBack]);

  const buildTriad = (
    profile: 'front-anchor' | 'front-secondary' | 'back-anchor' | 'back-blend'
  ): string => {
    for (let attempt = 0; attempt < 30; attempt++) {
      const triad: number[] = [];
      for (let i = 0; i < 3; i++) {
        const candidates = allowed.map((d) => {
          const base = pool.weightByDigit.get(d) ?? 0.9;
          const isCore = pool.coreDigits.includes(d);
          const isSec = pool.secondaryDigits.includes(d);

          let bias = 1;
          if (profile === 'front-anchor') {
            bias = i === 0 ? (isCore ? 1.8 : 0.9) : isSec ? 1.7 : 1.0;
          } else if (profile === 'front-secondary') {
            bias = i === 0 ? (isSec ? 2.0 : 0.9) : isCore ? 1.5 : 1.1;
          } else if (profile === 'back-anchor') {
            bias = i === 2 ? (isCore ? 1.9 : 0.8) : isSec ? 1.6 : 1.0;
          } else {
            bias = i === 1 ? (isSec ? 1.9 : 1.0) : isCore ? 1.4 : 1.2;
          }

          const alreadyIn = triad.includes(d) ? 0.22 : 1;
          return { digit: d, weight: base * bias * alreadyIn };
        });

        triad.push(sampleWeighted(candidates, rng));
      }

      const str = triad.join('');
      const hasCoreOrSec = triad.some(
        (d) => pool.coreDigits.includes(d) || pool.secondaryDigits.includes(d)
      );
      const endsLikeFirstPrize = str.slice(1) === fpLast2;

      if (!usedTriads.has(str) && hasCoreOrSec && !endsLikeFirstPrize) {
        usedTriads.add(str);
        return str;
      }
    }

    const fallback = `${pool.secondaryDigits[0] ?? 9}${pool.coreDigits[1] ?? 5}${pool.secondaryDigits[2] ?? 3}`;
    usedTriads.add(fallback);
    return fallback;
  };

  return {
    frontThree: [buildTriad('front-anchor'), buildTriad('front-secondary')],
    backThree: [buildTriad('back-anchor'), buildTriad('back-blend')],
  };
}

/**
 * ENGINE 3: เลขท้าย 2 ตัว (2 ชุด)
 * Weighted probabilistic draw over harmonious Core+Secondary pairs so consecutive draw dates
 * shift authentically with draw-day transits instead of locking onto one static natal pair.
 */
function runTwoDigitEngine(
  pool: SharedAstroScorePool,
  firstPrize6: string,
  backThree: [string, string],
  drawTriggerDigit: number,
  seed: string
): { backTwo: [string, string]; pairLabelSummary: string } {
  const rng = createSeededRng(`${seed}|ENGINE_3_TWO_DIGIT`);
  const activePool = [...pool.coreDigits, ...pool.secondaryDigits];

  const forbiddenTails = new Set<string>([
    firstPrize6.slice(4, 6),
    backThree[0].slice(1, 3),
    backThree[1].slice(1, 3),
  ]);

  interface ScoredPair {
    str: string;
    digits: [number, number];
    weight: number;
    label: string;
    mixesSecondary: boolean;
  }

  const candidates: ScoredPair[] = [];

  for (const a of activePool) {
    for (const b of activePool) {
      if (a === b) continue;
      const str = `${a}${b}`;
      if (forbiddenTails.has(str)) continue;

      const wa = pool.weightByDigit.get(a) ?? 1;
      const wb = pool.weightByDigit.get(b) ?? 1;
      const harmony = getPairHarmony(a, b);
      const aCore = pool.coreDigits.includes(a);
      const bCore = pool.coreDigits.includes(b);
      const mixesSecondary = (aCore && !bCore) || (!aCore && bCore);
      const hasDrawTrigger = a === drawTriggerDigit || b === drawTriggerDigit;

      const score =
        (wa + wb) * 7 +
        (harmony ? harmony.bonus : 6) +
        (mixesSecondary ? 9 : 0) +
        (hasDrawTrigger ? 14 : 0);

      candidates.push({
        str,
        digits: [a, b],
        weight: Math.pow(Math.max(1, score), 1.45),
        label: harmony ? harmony.label : 'คู่ดาวเกื้อหนุน',
        mixesSecondary,
      });
    }
  }

  const pickOne = (list: ScoredPair[]): ScoredPair => {
    const total = list.reduce((s, item) => s + item.weight, 0);
    let r = rng() * total;
    for (const item of list) {
      r -= item.weight;
      if (r <= 0) return item;
    }
    return list[0];
  };

  const pick1 =
    candidates.length > 0
      ? pickOne(candidates)
      : {
          str: `${pool.coreDigits[0]}${pool.secondaryDigits[0]}`,
          digits: [pool.coreDigits[0], pool.secondaryDigits[0]] as [number, number],
          weight: 50,
          label: 'คู่ดาวเด่น–รอง',
          mixesSecondary: true,
        };

  const rev1 = `${pick1.digits[1]}${pick1.digits[0]}`;
  const remainingForPick2 = candidates.filter((c) => {
    if (c.str === pick1.str || c.str === rev1) return false;
    // Prefer a fresh pair that introduces at least one different digit from pick1
    return c.digits[0] !== pick1.digits[0] && c.digits[1] !== pick1.digits[1];
  });

  const pick2 =
    remainingForPick2.length > 0
      ? pickOne(remainingForPick2)
      : candidates.find((c) => c.str !== pick1.str && c.str !== rev1) ?? {
          str: `${pool.secondaryDigits[1] ?? 9}${pool.coreDigits[1] ?? 5}`,
          digits: [pool.secondaryDigits[1] ?? 9, pool.coreDigits[1] ?? 5] as [number, number],
          weight: 45,
          label: 'คู่ดาวเสริมลาภ',
          mixesSecondary: true,
        };

  return {
    backTwo: [pick1.str, pick2.str],
    pairLabelSummary: `${pick1.str} (${pick1.label}) และ ${pick2.str} (${pick2.label})`,
  };
}

export function calculatePersonalForecast(input: PersonalInput): LotteryForecastResult {
  const yearCE = input.birthYearBE - 543;
  const safeDay = Math.min(input.birthDay, getDaysInMonth(input.birthMonth, input.birthYearBE));
  const birthDateObj = new Date(yearCE, input.birthMonth - 1, safeDay);

  const [drawY, drawM, drawD] = input.drawDate.split('-').map((n) => parseInt(n, 10));
  const drawDateObj = new Date(drawY, drawM - 1, drawD);

  const birthWeekdayIdx = birthDateObj.getDay();
  const birthWeekdayName = WEEKDAY_NAMES[birthWeekdayIdx];
  const birthPlanetDigit = WEEKDAY_PLANET[birthWeekdayIdx];
  const zodiac = getThaiZodiacSign(safeDay, input.birthMonth);

  let ageCompleted = drawY - yearCE;
  if (drawM < input.birthMonth || (drawM === input.birthMonth && drawD < safeDay)) {
    ageCompleted -= 1;
  }
  ageCompleted = Math.max(1, ageCompleted);
  const ageYarng = ageCompleted + 1;

  // Transit Taksa (ทักษาจรตามอายุย่าง)
  const birthRingIdx = TAKSA_RING.indexOf(birthPlanetDigit);
  const transitStartIdx = (birthRingIdx + (ageCompleted % 8)) % 8;
  const transitSriDigit = TAKSA_RING[(transitStartIdx + 3) % 8];
  const transitMulaDigit = TAKSA_RING[(transitStartIdx + 4) % 8];
  const transitKalakiniDigit = TAKSA_RING[(transitStartIdx + 7) % 8];

  // Real Astronomical Draw-Day Sky (changes every draw!)
  const drawSky = computeDrawDaySky(drawY, drawM, drawD);
  const drawWeekdayIdx = drawDateObj.getDay();
  const drawWeekdayName = WEEKDAY_NAMES[drawWeekdayIdx];
  const drawPlanetDigit = WEEKDAY_PLANET[drawWeekdayIdx];

  const nameNum = computeThaiNameNumerology(input.fullName);

  // Balanced 50% Personal Natal Chart + 50% Draw-Day Astronomical Transits
  const rawScores = new Map<number, number>();
  for (let d = 0; d <= 9; d++) rawScores.set(d, 0);
  const boost = (d: number, pts: number) => rawScores.set(d, (rawScores.get(d) ?? 0) + pts);

  // 1) Personal Chart Anchor (stays true to the person)
  boost(transitSriDigit, 21); // ศรีจรประจำอายุย่าง
  boost(zodiac.laphaRuler, 16); // เจ้าเรือนลาภะพื้นดวง
  boost(nameNum.rootDigit, 16); // เลขศาสตร์ชื่อ–สกุล
  boost(zodiac.kadumpaRuler, 12); // เจ้าเรือนกดุมพะ
  boost(transitMulaDigit, 10); // มูละจร
  boost(zodiac.puttaRuler, 9); // เจ้าเรือนปุตตะ

  // 2) Draw-Day Dynamic Astronomical Transits (genuinely shifts every draw!)
  const transitHighlights: { digit: number; houseName: string }[] = [];
  for (const [digitStr, signIdx] of Object.entries(drawSky.transitSignByPlanet)) {
    const pDigit = parseInt(digitStr, 10);
    const houseOffset = (signIdx - zodiac.index + 12) % 12;
    if (houseOffset === 10) {
      boost(pDigit, 25); // ดาวจรเข้าภพลาภะวันหวยออก!
      transitHighlights.push({ digit: pDigit, houseName: 'ลาภะ' });
    } else if (houseOffset === 1) {
      boost(pDigit, 19); // ดาวจรเข้าภพกดุมพะ (การเงิน)
      transitHighlights.push({ digit: pDigit, houseName: 'กดุมพะ' });
    } else if (houseOffset === 4) {
      boost(pDigit, 18); // ดาวจรเข้าภพปุตตะ (เสี่ยงโชค)
      transitHighlights.push({ digit: pDigit, houseName: 'ปุตตะ' });
    } else if (houseOffset === 0) {
      boost(pDigit, 16); // ดาวจรกุมราศีเกิด
      transitHighlights.push({ digit: pDigit, houseName: 'ตนุ' });
    } else if (houseOffset === 8) {
      boost(pDigit, 11); // ดาวจรเข้าภพศุภะ
    }
  }

  // Draw weekday planet, Moon-sign ruler, and Lunar Tithi (ดิถีขึ้น/แรม)
  boost(drawPlanetDigit, 19);
  boost(drawSky.moonSign.ruler, 17);
  boost(drawSky.tithiDigit, 15);
  boost(9, 8); // เกตุเสริมลางสังหรณ์

  // Strictly remove personal Kalakini
  boost(transitKalakiniDigit, -120);

  const pool = buildSharedScorePool(rawScores, transitKalakiniDigit);

  // Pick a dynamic draw-trigger digit (non-Kalakini) from this draw's sky
  const drawTriggerDigit =
    transitHighlights.find((t) => t.digit !== transitKalakiniDigit)?.digit ??
    (drawPlanetDigit !== transitKalakiniDigit ? drawPlanetDigit : drawSky.tithiDigit);

  // Run 3 Independent Engines
  const baseSeed = `${input.fullName.trim()}|${yearCE}-${input.birthMonth}-${safeDay}|${input.drawDate}|tithi-${drawSky.tithiNumber}`;
  const firstPrize6 = runFirstPrizeEngine(pool, baseSeed);
  const { frontThree, backThree } = runThreeDigitEngine(pool, firstPrize6, baseSeed);
  const { backTwo, pairLabelSummary } = runTwoDigitEngine(
    pool,
    firstPrize6,
    backThree,
    drawTriggerDigit,
    baseSeed
  );

  // Dynamic Draw-Day Outfit & Lucky Guide (Driven by Draw Weekday + Lunar Phase + Transit Planet, filtered by personal Kalakini!)
  const dayStyle = DRAW_DAY_COLOR_TABLE[drawWeekdayIdx];
  const sriPlanet = PLANETS[transitSriDigit];
  const kalakiniPlanet = PLANETS[transitKalakiniDigit];
  const triggerPlanet = PLANETS[drawTriggerDigit] ?? PLANETS[drawPlanetDigit];

  // Combine draw-day lucky colors + personal Sri accent, excluding personal Kalakini color
  const rawLuckyColors = [...dayStyle.wealthColors, ...dayStyle.supportColors, sriPlanet.colors[0]];
  const filteredLuckyColors = Array.from(new Set(rawLuckyColors)).filter(
    (c) => !kalakiniPlanet.colors.some((kc) => c.includes(kc.slice(0, 3)))
  );

  const lunarAction = drawSky.isWaxing
    ? `งวดนี้ตรงกับ${drawSky.lunarPhaseLabel} (ข้างขึ้นพลังเปิดรับ) เหมาะแก่การเริ่มเสี่ยงโชคช่วงเช้า–สาย และเลือกใบที่เห็นเด่นสะดุดตา`
    : `งวดนี้ตรงกับ${drawSky.lunarPhaseLabel} (ข้างแรมพลังนิ่งลึก) เหมาะแก่การเสี่ยงโชคแบบใจนิ่ง ไม่ตามกระแสคนอื่น และเชื่อลางสังหรณ์ตัวเอง`;

  const guide: DrawDayGuide = {
    drawWeekdayName,
    lunarPhaseLabel: drawSky.lunarPhaseLabel,
    luckyColors: filteredLuckyColors.slice(0, 3),
    avoidColor: `${dayStyle.avoidDayColor} (และสี${kalakiniPlanet.colors[0]}ตามทักษาคุณ)`,
    outfitTip: dayStyle.styleNote,
    luckyDirection: `${triggerPlanet.direction} (เสริมด้วย${sriPlanet.direction})`,
    bestTime: getBestTimeWindow(drawWeekdayIdx, drawTriggerDigit, drawSky.tithiNumber),
    actions: [dayStyle.dayAction, lunarAction, triggerPlanet.goodDeed],
  };

  const transitSummaryText =
    transitHighlights.length > 0
      ? `ดาว${PLANETS[transitHighlights[0].digit].name} (${transitHighlights[0].digit}) จรเข้าภพ${transitHighlights[0].houseName}`
      : `ดาวจันทร์จรอยู่ราศี${drawSky.moonSign.name} (${drawSky.lunarPhaseLabel})`;

  const displayName = input.fullName.trim();
  const explanation = `คุณ${displayName} (ราศี${zodiac.name} เกิดวัน${birthWeekdayName} อายุย่าง ${ageYarng} ปี) มีดาว${sriPlanet.name} (${transitSriDigit}) เป็นดาวศรีจร และผลรวมชื่อ–สกุล ${nameNum.total} (เด่น ${nameNum.rootDigit}) สำหรับงวดวัน${drawWeekdayName} (${drawSky.lunarPhaseLabel}) นี้มี${transitSummaryText} ทำให้พลังเลขประจำงวดเคลื่อนไปที่เลขเด่น ${pool.coreDigits.join(' · ')} ผสานเลขรอง ${pool.secondaryDigits.join(' · ')} โดยแยกคำนวณอิสระทั้ง 3 หมวดรางวัล และตัดเลขกาลกิณี (${transitKalakiniDigit}) ออกทั้งหมด`;

  const whisperQuote = `“งวดวัน${drawWeekdayName} ${drawSky.lunarPhaseLabel} นี้ กระแสดาวเปิดที่เลข ${pool.coreDigits[0]} และ ${pool.coreDigits[1]} เคลื่อนรับโชคทาง${triggerPlanet.direction}”`;

  return {
    mode: 'personal',
    displayName,
    drawDateLabel: formatThaiDateLabel(input.drawDate),
    firstPrize6,
    frontThree,
    backThree,
    backTwo,
    coreDigits: pool.coreDigits,
    secondaryDigits: pool.secondaryDigits,
    avoidDigit: transitKalakiniDigit,
    digitWeights: pool.digitWeights,
    engineNotes: {
      firstPrize: 'เรียงพลังตามโครงสร้าง 6 เรือนชะตา ผสานดาวจรประจำงวด',
      threeDigit: 'คัดด้วยหลักตรีโกณธาตุ ผสมเลขเด่น–เลขรอง แยกอิสระจากรางวัลที่ 1',
      twoDigit: `คัดจากคู่ดาวสมพงษ์ประจำงวด: ${pairLabelSummary}`,
    },
    whisperQuote,
    summaryTitle: `ดวงราศี${zodiac.name} · งวดวัน${drawWeekdayName}`,
    summaryMeta: `เลขเด่น ${pool.coreDigits.join(' · ')}  |  เลขรอง ${pool.secondaryDigits.join(' · ')}  |  เลี่ยงกาลกิณี ${transitKalakiniDigit}`,
    explanation,
    keyReasons: [
      { label: 'เลขเด่นประจำงวด (3 ตัว)', value: pool.coreDigits.map((d) => `${d} (${PLANETS[d].name})`).join(' · ') },
      { label: 'เลขรองเสริมมิติ (3 ตัว)', value: pool.secondaryDigits.map((d) => `${d} (${PLANETS[d].name})`).join(' · ') },
      { label: 'กระแสดาวจรงวดนี้', value: `${drawSky.lunarPhaseLabel} · ${transitSummaryText}` },
      { label: 'เลขกาลกิณีที่ตัดออก', value: `เลข ${transitKalakiniDigit} (ดาว${kalakiniPlanet.name})` },
    ],
    guide,
    generatedAt: Date.now(),
  };
}

export function generatePureLuckDraw(drawDate: string): LotteryForecastResult {
  const [drawY, drawM, drawD] = drawDate.split('-').map((n) => parseInt(n, 10));
  const drawDateObj = new Date(drawY, drawM - 1, drawD);
  const drawWeekdayIdx = drawDateObj.getDay();
  const drawWeekdayName = WEEKDAY_NAMES[drawWeekdayIdx];
  const drawPlanetDigit = WEEKDAY_PLANET[drawWeekdayIdx];
  const drawSky = computeDrawDaySky(drawY, drawM, drawD);

  const now = new Date();
  const entropySeed = `${Date.now()}|${Math.random()}|${drawDate}`;
  const rng = createSeededRng(entropySeed);

  const rawScores = new Map<number, number>();
  for (let d = 0; d <= 9; d++) {
    rawScores.set(d, rng() * 34);
  }
  rawScores.set(drawPlanetDigit, (rawScores.get(drawPlanetDigit) ?? 0) + 12);
  rawScores.set(drawSky.tithiDigit, (rawScores.get(drawSky.tithiDigit) ?? 0) + 9);
  rawScores.set(9, (rawScores.get(9) ?? 0) + 6);

  const pool = buildSharedScorePool(rawScores, null);

  const firstPrize6 = runFirstPrizeEngine(pool, entropySeed);
  const { frontThree, backThree } = runThreeDigitEngine(pool, firstPrize6, entropySeed);
  const { backTwo, pairLabelSummary } = runTwoDigitEngine(
    pool,
    firstPrize6,
    backThree,
    pool.coreDigits[0],
    entropySeed
  );

  const dayStyle = DRAW_DAY_COLOR_TABLE[drawWeekdayIdx];
  const leadPlanet = PLANETS[pool.coreDigits[0]] ?? PLANETS[drawPlanetDigit];
  const drawPlanet = PLANETS[drawPlanetDigit];

  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} น.`;

  const guide: DrawDayGuide = {
    drawWeekdayName,
    lunarPhaseLabel: drawSky.lunarPhaseLabel,
    luckyColors: [...dayStyle.wealthColors, dayStyle.supportColors[0]].slice(0, 3),
    avoidColor: dayStyle.avoidDayColor,
    outfitTip: dayStyle.styleNote,
    luckyDirection: leadPlanet.direction,
    bestTime: getBestTimeWindow(drawWeekdayIdx, pool.coreDigits[0], drawSky.tithiNumber),
    actions: [
      dayStyle.dayAction,
      leadPlanet.goodDeed,
      'เก็บสลากไว้ในช่องกระเป๋าสตางค์ที่เรียบร้อยสะอาดตาไม่พับยับ',
    ],
  };

  const whisperQuote = `“เสียงกระซิบยาม ${timeStr} งวดวัน${drawWeekdayName} ชี้กระแสไปที่เลข ${pool.coreDigits[0]} และ ${pool.coreDigits[1]}”`;

  return {
    mode: 'random',
    displayName: 'เสี่ยงทายตามจังหวะดวง',
    drawDateLabel: formatThaiDateLabel(drawDate),
    firstPrize6,
    frontThree,
    backThree,
    backTwo,
    coreDigits: pool.coreDigits,
    secondaryDigits: pool.secondaryDigits,
    avoidDigit: null,
    digitWeights: pool.digitWeights,
    engineNotes: {
      firstPrize: 'สุ่มถ่วงน้ำหนัก 6 ตำแหน่งตามกระแสยามเวลาขณะกด',
      threeDigit: 'คำนวณเลขหน้า–ท้าย 3 ตัวแยกอิสระจากรางวัลที่ 1',
      twoDigit: `จับคู่ดาวสมพงษ์: ${pairLabelSummary}`,
    },
    whisperQuote,
    summaryTitle: `เสี่ยงทายพรายกระซิบ · งวดวัน${drawWeekdayName}`,
    summaryMeta: `เลขเด่น ${pool.coreDigits.join(' · ')}  |  เลขรอง ${pool.secondaryDigits.join(' · ')}  |  จับยาม ${timeStr}`,
    explanation: `ชุดเลขนี้จับกระแสยามเสี่ยงทายเวลา ${timeStr} ผสานกำลังดาววันออกรางวัล (วัน${drawWeekdayName} ${drawSky.lunarPhaseLabel} · ดาว${drawPlanet.name}) ได้เลขเด่น ${pool.coreDigits.join(' · ')} และเลขรอง ${pool.secondaryDigits.join(' · ')} โดยแยกคำนวณอิสระทั้ง 3 หมวดรางวัลเพื่อให้ได้ตัวเลขหลากหลายไม่ซ้ำกัน`,
    keyReasons: [
      { label: 'เลขเด่นรอบนี้ (3 ตัว)', value: pool.coreDigits.map((d) => `${d} (${PLANETS[d].name})`).join(' · ') },
      { label: 'เลขรองเสริมมิติ (3 ตัว)', value: pool.secondaryDigits.map((d) => `${d} (${PLANETS[d].name})`).join(' · ') },
      { label: 'ดาววันออกรางวัล', value: `วัน${drawWeekdayName} (${drawSky.lunarPhaseLabel}) · ดาว${drawPlanet.name}` },
      { label: 'ทิศเปิดรับโชค', value: leadPlanet.direction },
    ],
    guide,
    generatedAt: Date.now(),
  };
}
