export const SHARK =
  'https://images.fillout.com/orgid-407996/flowpublicid-anon-zite/widgetid-default/wRnAzpwrV2c6w4X9VS4BEA/pasted-image-1793314257480.png';

export const ROLE_STYLE: Record<string, { color: string; label: string }> = {
  Owner: { color: 'bg-amber-400/15 text-amber-300 border-amber-400/40', label: '👑 Owner' },
  'Co-Owner': { color: 'bg-orange-400/15 text-orange-300 border-orange-400/40', label: '💠 Co-Owner' },
  Admin: { color: 'bg-rose-500/15 text-rose-300 border-rose-500/40', label: '⚡ Admin' },
  Mod: { color: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40', label: '🛡️ Mod' },
  'Temp Mod': { color: 'bg-teal-400/15 text-teal-200 border-teal-400/40', label: '⏳ Temp Mod' },
};
export const ROLES = ['Owner', 'Co-Owner', 'Admin', 'Mod', 'Temp Mod', 'Member'];
export const rank = (role?: string) => {
  const i = ROLES.indexOf(role || 'Member');
  return i < 0 ? 0 : 5 - i;
};
export const SHOP = [
  { id: 'sneakerhead', name: '👟 Sneakerhead', price: 500 },
  { id: 'sharklord', name: '🦈 Shark Lord', price: 1500 },
  { id: 'diamondfin', name: '💎 Diamond Fin', price: 4000 },
  { id: 'brainrotking', name: '🧠 Brainrot King', price: 10000 },
  { id: 'tralalegend', name: '🌊 Tralalegend', price: 25000 },
];
export const errMsg = (e: unknown) =>
  (e as { userFacingMessage?: string })?.userFacingMessage || (e as Error)?.message || 'Something went wrong';
