import { START_BALANCE } from './config';

/**
 * The fictional-credit wallet. It lives in memory only: a page refresh always returns to the opening balance.
 *
 * Every paid round has a unique id. A round can be started once and settled once, so a double click or a
 * repeated call can never charge the stake twice or credit a win twice.
 */
export class Wallet {
  private bal = START_BALANCE;
  private open: { id: number; stake: number; credited: number } | null = null;
  private nextId = 1;
  private settled = new Set<number>();
  readonly listeners = new Set<() => void>();
  sessionStaked = 0;
  sessionReturned = 0;
  roundsPlayed = 0;

  get balance(): number {
    return this.bal;
  }

  get activeRound(): number | null {
    return this.open?.id ?? null;
  }

  canAfford(stake: number): boolean {
    return !this.open && Number.isInteger(stake) && stake > 0 && this.bal >= stake;
  }

  /** Deducts the stake and opens a round. Returns the round id, or null when the round may not start. */
  begin(stake: number, counted = true): number | null {
    if (!this.canAfford(stake)) return null;
    const id = this.nextId++;
    this.bal -= stake;
    this.open = { id, stake, credited: 0 };
    if (counted) {
      this.sessionStaked += stake;
      this.roundsPlayed += 1;
    }
    this.emit();
    return id;
  }

  /** Credits part of a round's win as it is presented. Ignored for a round that is not open. */
  credit(id: number, amount: number, counted = true): boolean {
    if (!this.open || this.open.id !== id || amount <= 0 || !Number.isInteger(amount)) return false;
    this.bal += amount;
    this.open.credited += amount;
    if (counted) this.sessionReturned += amount;
    this.emit();
    return true;
  }

  /** Closes the round. Returns the amount credited in total, or null if the round was already closed. */
  settle(id: number): number | null {
    if (!this.open || this.open.id !== id || this.settled.has(id)) return null;
    this.settled.add(id);
    const credited = this.open.credited;
    this.open = null;
    this.emit();
    return credited;
  }

  reset(): void {
    this.bal = START_BALANCE;
    this.open = null;
    this.sessionStaked = 0;
    this.sessionReturned = 0;
    this.roundsPlayed = 0;
    this.emit();
  }

  get sessionNet(): number {
    return this.sessionReturned - this.sessionStaked;
  }

  private emit() {
    this.listeners.forEach((l) => l());
  }
}
