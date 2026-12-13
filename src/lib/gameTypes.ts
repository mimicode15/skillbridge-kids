export const SCOOP_BATCHES = [5, 10, 15] as const;
export const MIN_SCOOP_PRICE = 15;
export const MAX_SCOOP_PRICE = 50;
export const ICE_OWNER_CASH = 200;
export const ICE_WALLET = 100;
export const ICE_SAVINGS_GOAL = 60;
export const ICE_PROFIT_GOAL = 80;
export const SAVE_AMOUNT = 20;
export const ROUNDS = 5;

export type Perk = "sample" | "bulk_ice" | "flash_sale";
export type Reason = "regular" | "rain" | "allowance";
export type IceOutcome = "deal" | "walk";
export type CartLevel = 1 | 2 | 3;

export type IceState = {
  scoops: number;
  price: number;
  perk: Perk | null;
  offerPrice: number | null;
  offerScoops: number | null;
  offerReason: Reason | null;
  happiness: number;
  cones: number;
  eventEndsAt: number;
  lastTakeawayEn: string;
  lastTakeawayTh: string;
  lastOutcome: IceOutcome | null;
  lastProfit: number;
  lastWaste: number;
  lastPaid: number;
};

export function defaultIce(eventEndsAt = 0): IceState {
  return {
    scoops: 0,
    price: 25,
    perk: null,
    offerPrice: null,
    offerScoops: null,
    offerReason: null,
    happiness: 0,
    cones: 0,
    eventEndsAt,
    lastTakeawayEn: "",
    lastTakeawayTh: "",
    lastOutcome: null,
    lastProfit: 0,
    lastWaste: 0,
    lastPaid: 0,
  };
}
