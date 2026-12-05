import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { botPost, claimDaily, coinflip, fail, getActiveMember, steal } from '../lib/server';
import { buy, give, equip, unequip } from '../lib/casinoGames';

const SYMBOLS = ['🦈', '👟', '🍕', '🍝', '💎', '7️⃣'];
const PAYOUT: Record<string, number> = { '🦈': 10, '👟': 5, '🍕': 4, '🍝': 3, '💎': 15, '7️⃣': 25 };

export const casino = publicFn({
  method: 'POST',
  description: 'Casino and coin actions: daily, coinflip, slots, high card, steal, leaderboard',
})
  .validator(z.object({
    sessionToken: z.string().optional(),
    game: z.enum(['daily', 'coinflip', 'slots', 'highcard', 'steal', 'leaderboard', 'buy', 'give', 'equip', 'unequip']),
    bet: z.number().optional(),
    pick: z.string().optional(),
    targetId: z.string().optional(),
  }))
  .handler(async ({ data: input, context }): Promise<any> => {
    const me = await getActiveMember(context.user?.id, input.sessionToken);
    const bet = Math.floor(input.bet || 0);
    const checkBet = () => {
      if (bet < 1) fail('Bet must be at least 1 coin.');
      if (bet > (me.coins || 0)) fail("You don't have enough coins.");
    };
    switch (input.game) {
      case 'leaderboard': {
        const { records } = await zite.profiles.findAll({ sort: [{ field: 'coins', direction: 'desc' }], limit: 25, fields: ['id', 'displayName', 'avatarUrl', 'coins', 'role', 'streak', 'shopRole', 'specialRole', 'decoration', 'profileColor'] });
        return { leaderboard: records };
      }
      case 'equip': return { text: await equip(me, input.pick || '') };
      case 'unequip': return { text: await unequip(me, input.pick || '') };
      case 'buy': return { text: await buy(me, input.pick || '') };
      case 'give': {
        const t = input.targetId ? await zite.profiles.findOne({ id: input.targetId }) : undefined;
        if (!t) fail('Pick someone.');
        return { text: await give(me, t!, bet) };
      }
      case 'daily': return claimDaily(me);
      case 'coinflip': return coinflip(me, bet, input.pick || 'heads');
      case 'steal': {
        const t = input.targetId ? await zite.profiles.findOne({ id: input.targetId }) : undefined;
        if (!t) fail('Pick someone to rob.');
        const text = await steal(me, t!);
        await botPost('casino', text);
        return { text };
      }
      case 'slots': {
        checkBet();
        const reels = [0, 1, 2].map(() => SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]);
        let mult = 0;
        if (reels[0] === reels[1] && reels[1] === reels[2]) mult = PAYOUT[reels[0]];
        else if (reels[0] === reels[1] || reels[1] === reels[2] || reels[0] === reels[2]) mult = 1.5;
        const won = Math.floor(bet * mult);
        const coins = (me.coins || 0) - bet + won;
        await zite.profiles.update({ id: me.id, record: { coins } });
        if (mult >= 10) await botPost('casino', `🎰 JACKPOT! ${me.displayName} hit ${reels.join('')} and won **${won}** coins!`);
        return { reels, won, coins, text: won ? `Won ${won} coins!` : `Lost ${bet} coins.` };
      }
      case 'highcard': {
        checkBet();
        const you = 1 + Math.floor(Math.random() * 13);
        const dealer = 1 + Math.floor(Math.random() * 13);
        const delta = you > dealer ? bet : you < dealer ? -bet : 0;
        const coins = (me.coins || 0) + delta;
        await zite.profiles.update({ id: me.id, record: { coins } });
        return { you, dealer, coins, text: delta > 0 ? `You win ${bet}!` : delta < 0 ? `Dealer wins. Lost ${bet}.` : 'Push — tie!' };
      }
    }
  });

export type CasinoInputType = NonNullable<Parameters<typeof casino>[0]>['data'];
