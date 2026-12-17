import { DifficultyMode, DishDefinition, DishId } from '../types/game';

export const CANVAS_WIDTH = 760;
export const CANVAS_HEIGHT = 600;

export const WHOLESALE_DOCK_ZONE = {
  xMin: 210,
  xMax: 550,
  yMin: 18,
  yMax: 120,
};

export const DISHES: Record<DishId, DishDefinition> = {
  noodles: {
    id: 'noodles',
    nameTh: 'ก๋วยเตี๋ยวเรือ',
    shortNameTh: 'เตี๋ยวเรือ',
    hotkey: '1',
    prepTime: 1.15,
    basePrice: 60,
    baseScore: 120,
    stockNameTh: 'เส้นและหมูตุ๋น',
    maxStock: 6,
    initialStock: 5,
    noGarnishLabel: 'ไม่ใส่ผัก',
    extraToppingLabel: 'เพิ่มลูกชิ้น',
    accentColor: '#B45309',
    plateColor: '#FDE68A',
    cultureTitle: 'ก๋วยเตี๋ยวเรือชามจิ๋ว',
    cultureOrigin: 'คลองรังสิตและลำน้ำภาคกลาง',
    cultureFact:
      'เอกลักษณ์ของก๋วยเตี๋ยวเรือคือชามขนาดเล็กที่ช่วยให้แม่ค้าลวกและถือเสิร์ฟบนเรือพายที่โคลงเคลงได้สะดวก น้ำซุปเข้มข้นด้วยเครื่องเทศและสมุนไพรไทย',
  },
  padthai: {
    id: 'padthai',
    nameTh: 'ผัดไทยกุ้งสด',
    shortNameTh: 'ผัดไทย',
    hotkey: '2',
    prepTime: 1.25,
    basePrice: 90,
    baseScore: 160,
    stockNameTh: 'เส้นจันท์และกุ้ง',
    maxStock: 5,
    initialStock: 4,
    noGarnishLabel: 'ไม่ใส่ถั่ว',
    extraToppingLabel: 'เพิ่มไข่ปู/ไข่คู่',
    accentColor: '#EA580C',
    plateColor: '#FED7AA',
    cultureTitle: 'ผัดไทยเตาถ่านริมน้ำ',
    cultureOrigin: 'อาหารจานด่วนคู่ชุมชนริมคลอง',
    cultureFact:
      'แม่ค้าพายเรือจะตั้งกระทะเหล็กใบใหญ่บนเตาถ่านกลางลำเรือ ใช้ซอสมะขามเปียกเคี่ยวกับน้ำตาลปี๊บ ผัดเส้นจันท์เหนียวนุ่มเสิร์ฟร้อนๆ ในกระทงใบตอง',
  },
  mango: {
    id: 'mango',
    nameTh: 'ข้าวเหนียวมะม่วง',
    shortNameTh: 'ข้าวเหนียวมะม่วง',
    hotkey: '3',
    prepTime: 0.9,
    basePrice: 100,
    baseScore: 150,
    stockNameTh: 'มะม่วงและกะทิ',
    maxStock: 5,
    initialStock: 4,
    noGarnishLabel: 'ไม่โรยถั่วทอง',
    extraToppingLabel: 'กะทิพิเศษ',
    accentColor: '#D97706',
    plateColor: '#FEF08A',
    cultureTitle: 'ข้าวเหนียวมะม่วงน้ำดอกไม้',
    cultureOrigin: 'ขนมไทยยอดนิยมของนักท่องเที่ยวตลาดน้ำ',
    cultureFact:
      'ข้าวเหนียวเขี้ยวงูมูนกับหัวกะทิสดหอมใบเตย ทานคู่กับมะม่วงน้ำดอกไม้สุกหวานฉ่ำ เป็นสินค้าขึ้นชื่อที่เรือนักท่องเที่ยวมักกวักมือเรียกซื้อมากที่สุด',
  },
  tea: {
    id: 'tea',
    nameTh: 'ชาไทยโบราณ',
    shortNameTh: 'ชาไทย',
    hotkey: '4',
    prepTime: 0.75,
    basePrice: 45,
    baseScore: 95,
    stockNameTh: 'ใบชาและนมสด',
    maxStock: 7,
    initialStock: 6,
    noGarnishLabel: 'หวานน้อย',
    extraToppingLabel: 'เพิ่มไข่มุกบุก',
    accentColor: '#C2410C',
    plateColor: '#FFEDD5',
    cultureTitle: 'กาแฟโบราณและชาชักถุงกระดาษ',
    cultureOrigin: 'เรือชงเครื่องดื่มคลองดำเนินสะดวก',
    cultureFact:
      'เรือขายน้ำจะมีถุงชงผ้าดิบกับหม้อต้มน้ำร้อนตั้งอยู่หัวเรือ ชงชาไทยสีส้มหอมกรุ่นเทใส่น้ำแข็งป่น ช่วยดับร้อนระหว่างเดินชมตลาดน้ำได้เป็นอย่างดี',
  },
};

export const DISH_LIST: DishDefinition[] = [
  DISHES.noodles,
  DISHES.padthai,
  DISHES.mango,
  DISHES.tea,
];

export const DIFFICULTY_CONFIG: Record<
  DifficultyMode,
  {
    labelTh: string;
    subtitleTh: string;
    roundSeconds: number;
    spawnIntervalBase: number;
    rushSpawnInterval: number;
    driftSpeedBase: number;
    hazardMinInterval: number;
    hazardMaxInterval: number;
    vipChance: number;
    hearts: number;
  }
> = {
  standard: {
    labelTh: 'คลองเช้าสุดปั่น',
    subtitleTh: '90 วินาที · น้ำไหลปานกลาง · เหมาะสำหรับเริ่มท้าทาย',
    roundSeconds: 90,
    spawnIntervalBase: 4.1,
    rushSpawnInterval: 1.9,
    driftSpeedBase: 26,
    hazardMinInterval: 15,
    hazardMaxInterval: 21,
    vipChance: 0.28,
    hearts: 3,
  },
  hardcore: {
    labelTh: 'คลองเชี่ยวมหาโหด',
    subtitleTh: '90 วินาที · น้ำเชี่ยวจัด · เรือหางยาวถี่ · VIP เรื่องมาก',
    roundSeconds: 90,
    spawnIntervalBase: 3.1,
    rushSpawnInterval: 1.45,
    driftSpeedBase: 36,
    hazardMinInterval: 11,
    hazardMaxInterval: 16,
    vipChance: 0.38,
    hearts: 3,
  },
};

export const MARKET_CULTURE_TIPS = [
  {
    title: 'ศิลปะการทรงตัวบนเรือพาย',
    body: 'แม่ค้าตลาดน้ำตัวจริงต้องถ่ายน้ำหนักตัวให้สมดุลเวลาเรือหางยาวแล่นผ่าน มิฉะนั้นหม้อน้ำซุปอาจคว่ำได้ การกดทรงตัวทันท่วงทีคือกุญแจสำคัญ!',
  },
  {
    title: 'จังหวะการเติมวัตถุดิบ',
    body: 'เรือพายมีพื้นที่จำกัด จึงบรรทุกวัตถุดิบได้ไม่มาก แม่ค้าจึงต้องคอยสังเกตสต็อกและพายแวะท่าน้ำขายส่งก่อนวัตถุดิบหลักจะหมดกลางคลอง',
  },
  {
    title: 'มารยาทและมิตรไมตรีทางน้ำ',
    body: 'ลูกค้า VIP มักสั่งปรับสูตรเฉพาะตัว เช่น ไม่ใส่ผักหรือเพิ่มเครื่อง การฟังออเดอร์ให้แม่นยำและเสิร์ฟให้ไวจะช่วยสร้างชื่อเสียงและรายได้มหาศาล',
  },
];

export const REGULAR_NAMES = [
  'ลุงสมชาย',
  'ป้าศรี',
  'พี่แก้ว',
  'น้องมินต์',
  'คุณนพ',
  'แม่ค้าแป้ง',
  'นักท่องเที่ยว',
  'ครูมานะ',
];

export const VIP_NAMES = [
  'ท่านเจ้าคุณ VIP',
  'คุณหญิงแพรว VIP',
  'เชฟมิชลิน VIP',
  'เศรษฐีคลองใหญ่ VIP',
];
