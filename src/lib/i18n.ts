import type { ItemId, MissReason } from "./gameEngine";
import { formatBaht, itemName } from "./gameEngine";

export type Lang = "en" | "th";

const en = {
  brand: "SkillBridge Kids",
  tagline: "2 players. 1 simulation. Real skills learned.",
  roomCode: "Room Code",
  round: "Round",
  ownerProfit: "Owner Profit",
  customer: "Customer",
  items: "items",
  savedWord: "saved",
  bizOwner: "Biz Owner",
  bizFocus: "Focus: Running a successful business",
  customerRole: "Customer",
  customerFocus: "Focus: Personal Finance Management",
  playerScreen: "Player Screen",
  openStall: "Open Stall",
  buySelected: "Buy Selected",
  skipSave: "Skip & Save",
  you: "You",
  partner: "Partner",
  cash: "Cash",
  profit: "Profit",
  wallet: "Wallet",
  savings: "Savings jar",
  goal: "Goal",
  price: "Price",
  cost: "Cost",
  stock: "Stock",
  low: "Low",
  fair: "Fair",
  high: "High",
  tourists: "Tourist buyers",
  leftover: "Unsold if only tourists come",
  stocking: "Stock cost",
  notEnoughCash: "That stock costs more cash than you have.",
  need: "Need",
  want: "Want",
  advisor: "Elephant AI Advisor",
  buddy: "AI Buddy",
  listen: "Play tip",
  createRoom: "Create Room",
  joinRoom: "Join Room",
  codePlaceholder: "Code",
  pickRole: "Pick your role",
  lobbyLead: "Two players. One Chiang Mai night-market stall. No login — just a room code.",
  copied: "Copied",
  copy: "Copy",
  stallOpen: "The stall is open",
  playAgain: "Play Again",
  scoreTitle: "Concept Scorecard",
  bothWin: "Both of you did it!",
  ownerOnly: "The Biz Owner reached the profit goal.",
  customerOnly: "The Customer bought all 3 items and kept the savings goal.",
  neither: "Not yet — look at the goals and play again.",
  conceptsTitle: "3 concepts learned",
  needsTitle: "Needs vs. Wants",
  profitTitle: "Profit",
  demandTitle: "Price vs. Demand",
  needsBody:
    "A need is something useful you planned for, like a cotton tee. A want is fun, like fancy pants. Cover the need, then decide if a want still fits.",
  profitBody:
    "Profit is the money left after you pay for the clothes you stocked. Leftovers still cost money, even if nobody buys them.",
  demandBody:
    "A lower price brings more shoppers. A price that is too high sends them walking past. On a busy night, a fair price can sell a lot.",
  newsLabel: "Live Thai News via Exa",
  newsLive: "Live via Exa",
  stepOwner: "Owner Prices",
  stepShop: "Customer Shops",
  stepResult: "Result",
  newsOffline: "No live headline yet — tonight's market twist is on.",
  source: "Source",
  owned: "Got it",
  basket: "Basket",
  walletAfter: "Wallet after",
  jarAfter: "Jar after",
  loading: "Opening the stall…",
  roomMissing: "That room code was not found.",
  roleTaken: "That seat is already taken.",
  notFound: "No room uses that code.",
  badCode: "Enter a 4-letter room code.",
  share: "Share this code with your partner.",
  waiting: "Waiting for the other player",
  yourSeat: "This is your seat",
  locked: "Your partner uses these controls",
  waitingStall: "Waiting for the stall to open",
  soldOut: "Sold out",
  tooPricey: "Not enough in the wallet",
  alreadyOwn: "Already in your bag",
  startCash: "Start",
  profitGoal: "Profit goal",
  saveGoal: "Save at least",
  nights: "Five nights",
  playAgainHint: "Same room, same seats, scores back to zero.",
  margin: "Profit each",
  ifTourists: "If only tourists buy",
  openNeedsPartner: "Both players need a seat before the stall can open.",
  customerNeedsOpen: "The owner opens the stall, then you choose.",
  selectOne: "Tap the items you want, then buy.",
  emptySeat: "Empty seat",
  joinThis: "Sit down in this room",
  ownerWinsLabel: "Biz Owner",
  customerWinsLabel: "Customer",
  goalHit: "Goal met",
  goalMiss: "Not yet",
  finalCash: "Cash left",
  finalProfit: "Total profit",
  finalWallet: "Wallet left",
  finalSaved: "Saved",
  finalItems: "Items",
  night: "Night",
  brought: "This night taught",
  listenFail: "Reading the tip on this device",
  saving: "Saving…",
  scenario:
    "Chiang Mai Night Market! Owner: earn ฿300 profit. Customer: buy all 3 items & save ฿50!",
  turnPricing: "Waiting for Biz Owner to set prices...",
  turnShopping: "Stall is OPEN! Customer's turn to shop!",
  turnLobby: "Waiting for your partner to sit down...",
  turnBriefing: "Read tonight's mission together.",
  coachOwner: "Elephant Business Coach",
  coachCustomer: "Smart Saver Buddy",
  askPlaceholder: "Ask your coach…",
  send: "Send",
  profitLesson: "Profit (Revenue − Cost)",
  demandLesson: "Price vs. Demand",
  needsLesson: "Needs vs. Wants",
  budgetLesson: "Budgeting & Paying Yourself First",
  narrateLesson: "Hear the lesson",
  tryAgainShort: "Try again",
  winShort: "Win",
  partnerCoach: "Partner's AI Coach",
  inCart: "In Cart ✓",
  cartWaiting: "Pick now. Buy when open.",
  startDemo: "Start Demo",
  seeMission: "See My Mission →",
  imReady: "I'm Ready! Start Countdown",
  waitingReady: "Waiting for your partner to tap ready…",
  briefLine1: "Tonight you share a tiny elephant-pants stall at the Chiang Mai Night Market.",
  briefLine2: "One of you sells. One of you shops, saves, and tries to outsmart the other.",
  ownerMission:
    "🎯 Goal: Reach ฿300 profit in 5 rounds. ⚔️ Outsmart the Customer: Read demand and set smart prices so tourists & your rival buy—charge too much and they'll Skip & Save!",
  customerMission:
    "🎯 Goal: Buy all 3 items AND save ≥ ฿50. ⚔️ Outsmart the Biz Owner: Spot greedy prices—hit Skip & Save so they earn ฿0 from you while your Savings Jar grows!",
  marketOpen: "Market open!",
  of: "of",
  time: "Time",
  makeQty: "Make how many?",
  costToMake: "Cost to make",
  profitEach: "Profit per item",
  people: "People interested",
  totalCost: "Total cost",
  cheap: "Cheap",
  pricey: "Pricey",
  partnerTurn: "Partner's turn",
  waitingPartner: "Waiting for your partner",
  playingNow: "🔊 Playing...",
  buy: "Buy",
  savingsWarn: "Save ฿50 first.",
  mextyQuiz: "Continue Grade 4 Quiz in Mexty →",
  builtWith: "Built with Convex · Exa · ElevenLabs · Mexty",
};

const th = {
  brand: "SkillBridge Kids",
  tagline: "ผู้เล่น 2 คน. เกมจำลอง 1 เกม. ทักษะที่ใช้ได้จริง.",
  roomCode: "รหัสห้อง",
  round: "รอบ",
  ownerProfit: "กำไรเจ้าของ",
  customer: "ลูกค้า",
  items: "ชิ้น",
  savedWord: "ออมแล้ว",
  bizOwner: "เจ้าของร้าน",
  bizFocus: "โฟกัส: ทำธุรกิจให้สำเร็จ",
  customerRole: "ลูกค้า",
  customerFocus: "โฟกัส: บริหารการเงินส่วนตัว",
  playerScreen: "หน้าจอผู้เล่น",
  openStall: "เปิดร้าน",
  buySelected: "ซื้อที่เลือก",
  skipSave: "ข้ามแล้วออม",
  you: "คุณ",
  partner: "คู่เล่น",
  cash: "เงินสด",
  profit: "กำไร",
  wallet: "กระเป๋าเงิน",
  savings: "กระปุกออม",
  goal: "เป้าหมาย",
  price: "ราคา",
  cost: "ต้นทุน",
  stock: "สต็อก",
  low: "ต่ำ",
  fair: "พอดี",
  high: "สูง",
  tourists: "นักท่องเที่ยวที่น่าจะซื้อ",
  leftover: "ของเหลือ ถ้ามีแต่นักท่องเที่ยว",
  stocking: "ค่าสต็อก",
  notEnoughCash: "ค่าสต็อกนี้มากเกินเงินสดที่มี",
  need: "จำเป็น",
  want: "อยากได้",
  advisor: "ที่ปรึกษา AI ช้าง",
  buddy: "เพื่อน AI",
  listen: "ฟังทิป",
  createRoom: "สร้างห้อง",
  joinRoom: "เข้าห้อง",
  codePlaceholder: "รหัส",
  pickRole: "เลือกบทบาท",
  lobbyLead: "ผู้เล่นสองคน ร้านกางเกงช้างหนึ่งร้านที่เชียงใหม่ ไม่ต้องล็อกอิน ใช้แค่รหัสห้อง",
  copied: "คัดลอกแล้ว",
  copy: "คัดลอก",
  stallOpen: "ร้านเปิดแล้ว",
  playAgain: "เล่นอีกครั้ง",
  scoreTitle: "บัตรคะแนนแนวคิด",
  bothWin: "ทั้งคู่ทำสำเร็จ!",
  ownerOnly: "เจ้าของร้านถึงเป้าหมายกำไรแล้ว",
  customerOnly: "ลูกค้าซื้อครบ 3 ชิ้น และเก็บเงินออมได้ตามเป้า",
  neither: "ยังไม่ถึงเป้า — ดูเป้าหมายแล้วเล่นอีกครั้ง",
  conceptsTitle: "3 แนวคิดที่เรียนวันนี้",
  needsTitle: "ความจำเป็น vs ความอยาก",
  profitTitle: "กำไร",
  demandTitle: "ราคา vs ความต้องการ",
  needsBody:
    "ของจำเป็นคือสิ่งที่ใช้ได้ตามแผน เช่น เสื้อยืด ของอยากได้คือของสนุก เช่น กางเกงลายพิเศษ ซื้อของจำเป็นก่อน แล้วค่อยดูว่าของอยากได้ยังพอดีกระเป๋าไหม",
  profitBody:
    "กำไรคือเงินที่เหลือหลังจ่ายค่าของที่เตรียมไว้ ของขายไม่หมดก็ยังมีต้นทุน",
  demandBody:
    "ราคาต่ำ คนซื้อมากขึ้น ราคาสูงไป คนเดินผ่าน ในคืนที่คนเยอะ ราคาพอดีขายได้มาก",
  newsLabel: "ข่าวไทยสดผ่าน Exa",
  newsLive: "สดผ่าน Exa",
  stepOwner: "เจ้าของตั้งราคา",
  stepShop: "ลูกค้าเลือกซื้อ",
  stepResult: "ผลลัพธ์",
  newsOffline: "ยังไม่มีหัวข้อข่าวสด — ใช้เหตุการณ์ตลาดคืนนี้ไปก่อน",
  source: "แหล่งข่าว",
  owned: "ได้แล้ว",
  basket: "ตะกร้า",
  walletAfter: "กระเป๋าหลังซื้อ",
  jarAfter: "กระปุกหลังออม",
  loading: "กำลังเปิดร้าน…",
  roomMissing: "ไม่พบรหัสห้องนี้",
  roleTaken: "ที่นั่งนี้มีคนแล้ว",
  notFound: "ไม่มีห้องที่ใช้รหัสนี้",
  badCode: "ใส่รหัสห้อง 4 ตัวอักษร",
  share: "ส่งรหัสนี้ให้คู่เล่น",
  waiting: "รอผู้เล่นอีกคน",
  yourSeat: "ที่นั่งของคุณ",
  locked: "คู่เล่นเป็นคนใช้ปุ่มนี้",
  waitingStall: "รอเจ้าของเปิดร้าน",
  soldOut: "ของหมด",
  tooPricey: "เงินในกระเป๋าไม่พอ",
  alreadyOwn: "มีในถุงแล้ว",
  startCash: "เริ่มต้น",
  profitGoal: "เป้ากำไร",
  saveGoal: "ออมอย่างน้อย",
  nights: "ห้าคืน",
  playAgainHint: "ห้องเดิม ที่นั่งเดิม คะแนนเริ่มใหม่",
  margin: "กำไรต่อชิ้น",
  ifTourists: "ถ้ามีแต่นักท่องเที่ยวซื้อ",
  openNeedsPartner: "ต้องมีผู้เล่นทั้งสองที่นั่ง ร้านถึงจะเปิดได้",
  customerNeedsOpen: "รอเจ้าของเปิดร้าน แล้วค่อยเลือก",
  selectOne: "แตะของที่ต้องการ แล้วกดซื้อ",
  emptySeat: "ที่นั่งว่าง",
  joinThis: "นั่งในห้องนี้",
  ownerWinsLabel: "เจ้าของร้าน",
  customerWinsLabel: "ลูกค้า",
  goalHit: "ถึงเป้า",
  goalMiss: "ยังไม่ถึง",
  finalCash: "เงินสดคงเหลือ",
  finalProfit: "กำไรรวม",
  finalWallet: "เงินในกระเป๋า",
  finalSaved: "เงินออม",
  finalItems: "ของที่ได้",
  night: "คืน",
  brought: "คืนนี้สอนเรื่อง",
  listenFail: "กำลังอ่านทิปบนเครื่องนี้",
  saving: "กำลังออม…",
  scenario: "ตลาดกลางคืนเชียงใหม่! เจ้าของร้าน: ทำกำไร ฿300 ลูกค้า: ซื้อครบ 3 ชิ้น และออม ฿50!",
  turnPricing: "รอเจ้าของร้านตั้งราคา...",
  turnShopping: "ร้านเปิดแล้ว! ถึงตาลูกค้าเลือกซื้อ!",
  turnLobby: "รอคู่เล่นมานั่ง...",
  turnBriefing: "อ่านภารกิจคืนนี้ด้วยกัน",
  coachOwner: "โค้ชธุรกิจช้าง",
  coachCustomer: "เพื่อนออมเก่ง",
  askPlaceholder: "ถามโค้ชได้เลย…",
  send: "ส่ง",
  profitLesson: "กำไร (รายได้ − ต้นทุน)",
  demandLesson: "ราคา vs ความต้องการ",
  needsLesson: "ความจำเป็น vs ความอยาก",
  budgetLesson: "จัดงบและจ่ายให้ตัวเองก่อน",
  narrateLesson: "ฟังบทเรียน",
  tryAgainShort: "ลองอีกครั้ง",
  winShort: "ชนะ",
  partnerCoach: "โค้ชของอีกฝ่าย",
  inCart: "ในตะกร้า ✓",
  cartWaiting: "เลือกเลย ซื้อตอนร้านเปิด",
  startDemo: "เริ่มทดลอง",
  seeMission: "ดูภารกิจของฉัน →",
  imReady: "พร้อมแล้ว! เริ่มนับถอยหลัง",
  waitingReady: "รอคู่เล่นกดพร้อม…",
  briefLine1: "คืนนี้พวกคุณดูแลแผงกางเกงช้างเล็กๆ ที่ตลาดกลางคืนเชียงใหม่",
  briefLine2: "คนหนึ่งขาย อีกคนช้อป ออม และพยายามเอาชนะอีกฝ่าย",
  ownerMission:
    "🎯 เป้าหมาย: ทำกำไรให้ถึง ฿300 ใน 5 รอบ ⚔️ เอาชนะลูกค้า: อ่านความต้องการ แล้วตั้งราคาฉลาด ให้นักท่องเที่ยวและคู่แข่งยอมซื้อ ถ้าแพงไป พวกเขาจะกดข้ามแล้วออม!",
  customerMission:
    "🎯 เป้าหมาย: ซื้อครบ 3 ชิ้น และออมอย่างน้อย ฿50 ⚔️ เอาชนะเจ้าของร้าน: จับราคาที่แพงไป แล้วกดข้ามแล้วออม เพื่อให้เขาได้ ฿0 จากคุณ ขณะที่กระปุกออมโตขึ้น!",
  marketOpen: "ตลาดเปิดแล้ว!",
  of: "จาก",
  time: "เวลา",
  makeQty: "ทำกี่ชิ้น?",
  costToMake: "ต้นทุน",
  profitEach: "กำไรต่อชิ้น",
  people: "คนสนใจ",
  totalCost: "รวมต้นทุน",
  cheap: "ถูก",
  pricey: "แพง",
  partnerTurn: "ตาของเพื่อน",
  waitingPartner: "รอเพื่อนอยู่",
  playingNow: "🔊 กำลังพูด...",
  buy: "ซื้อ",
  savingsWarn: "ออม ฿50 ก่อนนะ",
  mextyQuiz: "ทำแบบทดสอบต่อใน Mexty →",
  builtWith: "Built with Convex · Exa · ElevenLabs · Mexty",
} satisfies typeof en;

export type Copy = typeof en;

const copy: Record<Lang, Copy> = { en, th };

export function copyFor(lang: Lang): Copy {
  return copy[lang];
}

export function roundBlurb(
  lang: Lang,
  round: {
    customerAction: "buy" | "skip";
    bought: readonly ItemId[];
    missed: readonly { itemId: ItemId; reason: MissReason }[];
    saved: number;
    npcSold: Record<ItemId, number>;
    profitDelta: number;
  },
): string {
  const tourists =
    lang === "th"
      ? `นักท่องเที่ยวซื้อเสื้อ ${round.npcSold.cotton_tee} ตัว กางเกงคลาสสิก ${round.npcSold.classic_elephant_pants} ตัว กางเกงมัดย้อม ${round.npcSold.tiedye_elephant_pants} ตัว`
      : `Tourists bought ${round.npcSold.cotton_tee} tee, ${round.npcSold.classic_elephant_pants} classic, ${round.npcSold.tiedye_elephant_pants} tie-dye`;
  const profit =
    lang === "th"
      ? `กำไร ${formatBaht(round.profitDelta)}`
      : `Profit ${formatBaht(round.profitDelta)}`;
  if (round.customerAction === "skip") {
    const saved =
      lang === "th"
        ? `คุณข้ามและออม ${formatBaht(round.saved)}`
        : `You skipped and saved ${formatBaht(round.saved)}`;
    return `${saved}. ${tourists}. ${profit}.`;
  }
  const bought =
    round.bought.length === 0
      ? lang === "th"
        ? "คุณไม่ได้ซื้ออะไร"
        : "You did not buy anything"
      : lang === "th"
        ? `คุณซื้อ ${round.bought.map((id) => itemName(id, "th")).join(", ")}`
        : `You bought ${round.bought.map((id) => itemName(id, "en")).join(", ")}`;
  const missed = round.missed
    .map((miss) => {
      const name = itemName(miss.itemId, lang);
      if (miss.reason === "stock") {
        return lang === "th" ? `${name} หมด` : `${name} was sold out`;
      }
      if (miss.reason === "wallet") {
        return lang === "th" ? `เงินไม่พอสำหรับ${name}` : `${name} did not fit in the wallet`;
      }
      return lang === "th" ? `มี${name}แล้ว` : `${name} was already in the bag`;
    })
    .join(lang === "th" ? " " : ". ");
  const sentence = [bought, missed, tourists, profit].filter(Boolean).join(". ");
  return sentence.endsWith(".") ? sentence : `${sentence}.`;
}
