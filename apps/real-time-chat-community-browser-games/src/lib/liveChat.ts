import type { ChatData } from '../pages/Chat';

export type Msg = ChatData['messages'][number];
export type Pending = {
  tempId: string; key: string; content: string; imageUrl?: string; replyToId?: string; at: number;
  target: { channelId?: string; dmWith?: string; groupId?: string }; status: 'sending' | 'failed';
};

const time = (m: Msg) => new Date(m.created || 0).getTime();

export function sortMsgs(list: Msg[]) {
  return list.sort((a, b) => time(a) - time(b) || a.id.localeCompare(b.id));
}

/** Adds streamed messages, keeping one copy of each in server order. */
export function mergeLive(existing: Msg[] = [], incoming: Msg[]) {
  const map = new Map(existing.map((m) => [m.id, m]));
  for (const m of incoming) map.set(m.id, m);
  return sortMsgs([...map.values()]);
}

/** A full reload is authoritative (pins, deletions), plus anything streamed after it. */
export function mergePoll(fromPoll: Msg[], existing: Msg[] = []) {
  const newest = fromPoll.length ? time(fromPoll[fromPoll.length - 1]) : 0;
  const ids = new Set(fromPoll.map((m) => m.id));
  return sortMsgs([...fromPoll, ...existing.filter((m) => !ids.has(m.id) && time(m) > newest)]);
}

export function pendingToMsg(p: Pending, meId: string) {
  return { id: p.tempId, authorId: meId, content: p.content, imageUrl: p.imageUrl || null, replyToId: p.replyToId || null, created: new Date(p.at).toISOString(), isBot: false, pinned: false } as unknown as Msg;
}

export function isConfirmed(p: Pending, list: Msg[], meId: string) {
  return list.some((m) => m.authorId === meId && (m.content || '') === p.content.trim() && (m.imageUrl || undefined) === p.imageUrl && time(m) >= p.at - 5000);
}
