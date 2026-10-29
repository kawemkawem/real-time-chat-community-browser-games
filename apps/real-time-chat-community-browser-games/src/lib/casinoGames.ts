import { zite } from 'zitejs/db';
import { fail, notify, type Profile } from './server';

import { SHOP, item } from './catalog';
export { SHOP };

type State =
  | { type: 'bj'; bet: number; player: number[]; dealer: number[] }
  | { type: 'tower'; bet: number; level: number };

const card = () => Math.min(10, 1 + Math.floor(Math.random() * 13)) || 1;
const total = (h: number[]) => {
  let t = h.reduce((a, b) => a + b, 0);
  if (h.includes(1) && t + 10 <= 21) t += 10;
  return t;
};
const show = (h: number[]) => h.map((c) => (c === 1 ? 'A' : c)).join(' ');
const getState = (me: Profile): State | null => {
  try { return me.gameState ? JSON.parse(me.gameState) : null; } catch { return null; }
};
const save = (me: Profile, coins: number, state: State | null) =>
  zite.profiles.update({ id: me.id, record: { coins, gameState: state ? JSON.stringify(state) : null } });
const takeBet = (me: Profile, bet: number) => {
  if (!Number.isFinite(bet) || bet < 1) fail('Bet must be at least 1 coin.');
  if (bet > (me.coins || 0)) fail("You don't have enough coins.");
  if (getState(me)) fail('Finish your current game first (/stand, /cashout).');
  return Math.floor(bet);
};
const TOWER_MULT = (lvl: number) => Math.round(Math.pow(1.45, lvl) * 100) / 100;
const TOWER_MAX = 8;

export async function blackjackStart(me: Profile, rawBet: number) {
  const bet = takeBet(me, rawBet);
  const s: State = { type: 'bj', bet, player: [card(), card()], dealer: [card(), card()] };
  const coins = (me.coins || 0) - bet;
  if (total(s.player) === 21) {
    const win = Math.floor(bet * 2.5);
    await save(me, coins + win, null);
    return `🃏 ${me.displayName} — BLACKJACK! [${show(s.player)}] Won **${win}** coins!`;
  }
  await save(me, coins, s);
  return `🃏 ${me.displayName} bet ${bet}. Your hand: [${show(s.player)}] = ${total(s.player)} · Dealer shows [${show([s.dealer[0]])}]. Type /hit or /stand.`;
}

export async function blackjackHit(me: Profile) {
  const s = getState(me);
  if (s?.type !== 'bj') fail('No blackjack game. Start one with /blackjack <bet>.');
  const g = s as Extract<State, { type: 'bj' }>;
  g.player.push(card());
  const t = total(g.player);
  if (t > 21) { await save(me, me.coins || 0, null); return `🃏 ${me.displayName} drew [${show(g.player)}] = ${t}. **BUST!** Lost ${g.bet}.`; }
  if (t === 21) return blackjackStand(me, g);
  await save(me, me.coins || 0, g);
  return `🃏 ${me.displayName}: [${show(g.player)}] = ${t}. /hit or /stand?`;
}

export async function blackjackStand(me: Profile, given?: State) {
  const s = given || getState(me);
  if (s?.type !== 'bj') fail('No blackjack game. Start one with /blackjack <bet>.');
  const g = s as Extract<State, { type: 'bj' }>;
  while (total(g.dealer) < 17) g.dealer.push(card());
  const p = total(g.player), d = total(g.dealer);
  const win = d > 21 || p > d ? g.bet * 2 : p === d ? g.bet : 0;
  await save(me, (me.coins || 0) + win, null);
  const res = win > g.bet ? `**WIN** +${win - g.bet}` : win === g.bet ? 'Push (bet returned)' : `Lost ${g.bet}`;
  return `🃏 ${me.displayName}: [${show(g.player)}]=${p} vs Dealer [${show(g.dealer)}]=${d} — ${res}`;
}

export async function towerStart(me: Profile, rawBet: number) {
  const bet = takeBet(me, rawBet);
  await save(me, (me.coins || 0) - bet, { type: 'tower', bet, level: 0 });
  return `🗼 ${me.displayName} started a tower climb for ${bet}. Each floor has 3 tiles, 1 hides a bomb 💣. Type /climb 1, /climb 2 or /climb 3 — or /cashout anytime.`;
}

export async function towerClimb(me: Profile, tile: number) {
  const s = getState(me);
  if (s?.type !== 'tower') fail('No tower game. Start one with /tower <bet>.');
  if (![1, 2, 3].includes(tile)) fail('Pick a tile: /climb 1, 2 or 3.');
  const g = s as Extract<State, { type: 'tower' }>;
  const bomb = 1 + Math.floor(Math.random() * 3);
  if (bomb === tile) { await save(me, me.coins || 0, null); return `💥 ${me.displayName} hit the bomb on floor ${g.level + 1}! Lost ${g.bet}.`; }
  g.level++;
  if (g.level >= TOWER_MAX) return towerCashout(me, g);
  await save(me, me.coins || 0, g);
  return `🗼 ${me.displayName} cleared floor ${g.level} (bomb was tile ${bomb}). Cashout now: **${Math.floor(g.bet * TOWER_MULT(g.level))}** · next floor: ${Math.floor(g.bet * TOWER_MULT(g.level + 1))}. /climb or /cashout`;
}

export async function towerCashout(me: Profile, given?: State) {
  const s = given || getState(me);
  if (s?.type !== 'tower') fail('No tower game to cash out.');
  const g = s as Extract<State, { type: 'tower' }>;
  if (g.level === 0) { await save(me, (me.coins || 0) + g.bet, null); return `🗼 ${me.displayName} backed out — bet returned.`; }
  const win = Math.floor(g.bet * TOWER_MULT(g.level));
  await save(me, (me.coins || 0) + win, null);
  return `🗼 ${me.displayName} cashed out at floor ${g.level} for **${win}** coins!`;
}

export async function dice(me: Profile, rawBet: number, guess: number) {
  const bet = takeBet(me, rawBet);
  if (!(guess >= 1 && guess <= 6)) fail('Guess a number 1-6: /dice <bet> <1-6>');
  const roll = 1 + Math.floor(Math.random() * 6);
  const coins = (me.coins || 0) - bet + (roll === guess ? bet * 5 : 0);
  await save(me, coins, null);
  return `🎲 ${me.displayName} guessed ${guess}, rolled **${roll}**. ${roll === guess ? `Won ${bet * 5}!` : `Lost ${bet}.`}`;
}

export async function roulette(me: Profile, rawBet: number, color: string) {
  const bet = takeBet(me, rawBet);
  const c = color.toLowerCase();
  if (!['red', 'black', 'green'].includes(c)) fail('Pick red, black or green: /roulette <bet> <color>');
  const n = Math.floor(Math.random() * 37);
  const res = n === 0 ? 'green' : n % 2 ? 'red' : 'black';
  const win = res === c ? (c === 'green' ? bet * 14 : bet * 2) : 0;
  await save(me, (me.coins || 0) - bet + win, null);
  return `🎡 ${me.displayName} bet ${bet} on ${c} — landed **${res} ${n}**. ${win ? `Won ${win}!` : `Lost ${bet}.`}`;
}

export async function give(me: Profile, target: Profile, amount: number) {
  amount = Math.floor(amount);
  if (target.id === me.id) fail("You can't give coins to yourself.");
  if (!(amount >= 1)) fail('Amount must be at least 1.');
  if (amount > (me.coins || 0)) fail("You don't have enough coins.");
  await zite.profiles.update({ id: me.id, record: { coins: (me.coins || 0) - amount } });
  await zite.profiles.update({ id: target.id, record: { coins: (target.coins || 0) + amount } });
  await notify([target.id], `🎁 ${me.displayName} gave you ${amount} coins!`, '/chat');
  return `🎁 ${me.displayName} gave **${amount}** coins to ${target.displayName}.`;
}

export function shopText() {
  return `🛒 **Shop** — ${SHOP.map((s) => `${s.name}: ${s.price} (/buy ${s.id})`).join(' · ')}. Equip with /equip <id>, remove with /unequip <role|decoration|color>.`;
}

const owned = (me: Profile) => {
  const set = new Set((me.ownedItems || '').split(',').filter(Boolean));
  const legacy = item(me.shopRole);
  if (legacy) set.add(legacy.id);
  return set;
};
const slot = { role: 'shopRole', decoration: 'decoration', color: 'profileColor' } as const;

export async function buy(me: Profile, id: string) {
  const it = item(id.toLowerCase());
  if (!it) fail('Unknown item. Type /shop to see what you can buy.');
  const set = owned(me);
  if (set.has(it!.id)) fail('You already own that.');
  if ((me.coins || 0) < it!.price) fail(`You need ${it!.price} coins.`);
  set.add(it!.id);
  await zite.profiles.update({ id: me.id, record: { coins: (me.coins || 0) - it!.price, ownedItems: [...set].join(','), [slot[it!.kind]]: it!.id } });
  return `🛒 ${me.displayName} bought and equipped **${it!.name}**!`;
}

export async function equip(me: Profile, id: string) {
  const it = item(id.toLowerCase());
  if (!it || !owned(me).has(it.id)) fail("You don't own that item.");
  await zite.profiles.update({ id: me.id, record: { [slot[it!.kind]]: it!.id } });
  return `✨ ${me.displayName} equipped **${it!.name}**`;
}

export async function unequip(me: Profile, kind: string) {
  const k = kind.toLowerCase() as keyof typeof slot;
  if (!slot[k]) fail('Use /unequip role, decoration or color.');
  await zite.profiles.update({ id: me.id, record: { [slot[k]]: null } });
  return `✨ ${me.displayName} unequipped their ${k}.`;
}
