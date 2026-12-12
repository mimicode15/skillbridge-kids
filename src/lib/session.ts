const PLAYER_KEY = "skillbridge-player-id";

export type Seat = "owner" | "customer";

export function getPlayerId(): string {
  const existing = sessionStorage.getItem(PLAYER_KEY);
  if (existing) return existing;
  const id = crypto.randomUUID();
  sessionStorage.setItem(PLAYER_KEY, id);
  return id;
}

export function roleKey(code: string): string {
  return `skillbridge-role-${code.toUpperCase()}`;
}

export function rememberSeat(code: string, seat: Seat): void {
  sessionStorage.setItem(roleKey(code), seat);
}

export function recallSeat(code: string): Seat | null {
  const value = sessionStorage.getItem(roleKey(code));
  if (value === "owner" || value === "customer") return value;
  return null;
}

export function forgetSeat(code: string): void {
  sessionStorage.removeItem(roleKey(code));
}
