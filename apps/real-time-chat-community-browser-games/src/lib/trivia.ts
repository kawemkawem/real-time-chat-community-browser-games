import { zite } from 'zitejs/db';
import { botPost, channelByName, type Profile } from './server';

const BANK: [string, string[], string][] = [
  ['What does Tralalero Tralala wear on his feet?', ['Crocs', 'Nike sneakers', 'Flip-flops', 'Boots'], 'B'],
  ['What is the largest ocean on Earth?', ['Atlantic', 'Indian', 'Arctic', 'Pacific'], 'D'],
  ['How many hearts does an octopus have?', ['1', '2', '3', '4'], 'C'],
  ['Which planet is known as the Red Planet?', ['Mars', 'Venus', 'Jupiter', 'Mercury'], 'A'],
  ['What is the capital of Italy?', ['Milan', 'Naples', 'Rome', 'Venice'], 'C'],
  ['Sharks are a type of…', ['Mammal', 'Fish', 'Reptile', 'Amphibian'], 'B'],
  ['What is 7 × 8?', ['54', '56', '58', '64'], 'B'],
  ['Which animal is the fastest on land?', ['Lion', 'Horse', 'Cheetah', 'Gazelle'], 'C'],
  ['What gas do plants absorb from the air?', ['Oxygen', 'Nitrogen', 'Carbon dioxide', 'Helium'], 'C'],
  ['How many sides does a hexagon have?', ['5', '6', '7', '8'], 'B'],
  ['Which game features blocks called Tetrominoes?', ['Minecraft', 'Tetris', 'Pac-Man', 'Snake'], 'B'],
  ['What is the hardest natural substance?', ['Gold', 'Iron', 'Diamond', 'Quartz'], 'C'],
  ['Who painted the Mona Lisa?', ['Van Gogh', 'Picasso', 'Da Vinci', 'Michelangelo'], 'C'],
  ['What is the boiling point of water in °C?', ['90', '100', '110', '120'], 'B'],
  ['Which country is pizza originally from?', ['USA', 'Greece', 'Italy', 'France'], 'C'],
  ['What is the largest mammal?', ['Elephant', 'Blue whale', 'Giraffe', 'Great white shark'], 'B'],
];
export const TRIVIA_REWARD = 75;

export async function postTrivia() {
  const { records } = await zite.trivia.findAll({ filters: { active: true }, limit: 20 });
  for (const r of records) await zite.trivia.update({ id: r.id, record: { active: false } });
  const [q, opts, ans] = BANK[Math.floor(Math.random() * BANK.length)];
  await zite.trivia.create({ record: { question: q, answer: ans, active: true } });
  await botPost('general', `🧠 **TRIVIA TIME!** ${q}\n**A)** ${opts[0]}  **B)** ${opts[1]}  **C)** ${opts[2]}  **D)** ${opts[3]}\nFirst to type the right letter wins **${TRIVIA_REWARD}** coins!`);
}

export async function checkTrivia(me: Profile, content: string, channelId: string) {
  const letter = content.trim().toUpperCase().replace(/[^A-D]/g, '');
  if (content.trim().length > 3 || letter.length !== 1) return;
  const t = await zite.trivia.findOne({ filters: { active: true } });
  if (!t || t.answer !== letter) return;
  await zite.trivia.update({ id: t.id, record: { active: false, winnerId: me.id } });
  const fresh = await zite.profiles.findOne({ id: me.id });
  await zite.profiles.update({ id: me.id, record: { coins: (fresh?.coins || 0) + TRIVIA_REWARD } });
  const ch = await channelByName('general');
  if (ch) await zite.messages.create({ record: { content: `🎉 @${me.displayName} got it! The answer was **${letter}**. +${TRIVIA_REWARD} coins!`, channelId, isBot: true, authorId: 'bot' } });
}
