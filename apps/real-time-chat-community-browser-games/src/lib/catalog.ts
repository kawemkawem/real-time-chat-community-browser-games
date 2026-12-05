export type ShopItem = { id: string; name: string; price: number; kind: 'role' | 'decoration' | 'color'; cls: string };

export const SHOP: ShopItem[] = [
  { id: 'sneakerhead', kind: 'role', name: '👟 Sneakerhead', price: 500, cls: 'bg-sky-500/15 text-sky-300 border-sky-400/60' },
  { id: 'shy', kind: 'role', name: '🙈 Shy', price: 800, cls: 'bg-slate-400/15 text-slate-200 border-dashed border-slate-300/60' },
  { id: 'kawaii', kind: 'role', name: '🌸 Kawaii', price: 1200, cls: 'bg-pink-400/20 text-pink-200 border-pink-300/70 rounded-full' },
  { id: 'sharklord', kind: 'role', name: '🦈 Shark Lord', price: 1500, cls: 'bg-blue-600/25 text-blue-200 border-blue-400/70' },
  { id: 'tralaleroog', kind: 'role', name: '🦈👟 Tralalero OG', price: 3000, cls: 'bg-gradient-to-r from-cyan-500/30 to-blue-600/30 text-cyan-100 border-2 border-cyan-300/80 shadow-[0_0_8px_rgba(34,211,238,0.5)]' },
  { id: 'diamondfin', kind: 'role', name: '💎 Diamond Fin', price: 4000, cls: 'bg-indigo-400/20 text-indigo-100 border-indigo-300/70' },
  { id: 'brainrotking', kind: 'role', name: '🧠 Brainrot King', price: 10000, cls: 'bg-lime-400/20 text-lime-200 border-double border-4 border-lime-300/70' },
  { id: 'tralalegend', kind: 'role', name: '🌊 Tralalegend', price: 25000, cls: 'bg-gradient-to-r from-amber-400/30 to-fuchsia-500/30 text-amber-100 border-2 border-amber-300/80' },
  { id: 'deco-ocean', kind: 'decoration', name: '🌊 Ocean Ring', price: 700, cls: 'ring-2 ring-sky-400 ring-offset-2 ring-offset-background' },
  { id: 'deco-flame', kind: 'decoration', name: '🔥 Flame Ring', price: 1500, cls: 'ring-2 ring-orange-500 ring-offset-2 ring-offset-background shadow-[0_0_14px_rgba(249,115,22,0.8)]' },
  { id: 'deco-sakura', kind: 'decoration', name: '🌸 Sakura Ring', price: 1500, cls: 'ring-2 ring-pink-300 ring-offset-2 ring-offset-background shadow-[0_0_14px_rgba(249,168,212,0.7)]' },
  { id: 'deco-gold', kind: 'decoration', name: '👑 Golden Halo', price: 5000, cls: 'ring-4 ring-amber-400 ring-offset-2 ring-offset-background shadow-[0_0_20px_rgba(251,191,36,0.9)]' },
  { id: 'deco-santa-hat', kind: 'decoration', name: '🎅 Santa Hat', price: 2000, cls: '' },
  { id: 'deco-reindeer', kind: 'decoration', name: '🦌 Reindeer Antlers', price: 2500, cls: '' },
  { id: 'deco-candy-cane', kind: 'decoration', name: '🍬 Candy Cane Ring', price: 1200, cls: 'ring-4 ring-red-500 ring-offset-2 ring-offset-background shadow-[0_0_12px_rgba(220,38,38,0.65)]' },
  { id: 'deco-snowflake-halo', kind: 'decoration', name: '❄️ Snowflake Halo', price: 4000, cls: '' },
  { id: 'color-ocean', kind: 'color', name: '💙 Ocean Name', price: 400, cls: 'text-sky-300' },
  { id: 'color-toxic', kind: 'color', name: '💚 Toxic Name', price: 600, cls: 'text-lime-300' },
  { id: 'color-sakura', kind: 'color', name: '🩷 Sakura Name', price: 600, cls: 'text-pink-300' },
  { id: 'color-sunset', kind: 'color', name: '🧡 Sunset Name', price: 1200, cls: 'bg-gradient-to-r from-orange-300 to-pink-400 bg-clip-text text-transparent' },
];

export const item = (idOrName?: string) => SHOP.find((s) => s.id === idOrName || s.name === idOrName);
