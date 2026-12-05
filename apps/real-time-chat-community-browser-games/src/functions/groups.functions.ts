import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { fail, getActiveMember, notify } from '../lib/server';

const MAX = 25;
const split = (s?: string) => (s || '').split(',').filter(Boolean);

export const groups = publicFn({
  method: 'POST',
  description: 'Creates and manages private group chats (invite, leave, rename, remove, delete)',
})
  .validator(z.object({
    sessionToken: z.string().optional(),
    action: z.enum(['create', 'invite', 'leave', 'update', 'remove', 'delete']),
    id: z.string().optional(),
    name: z.string().max(40).optional(),
    imageUrl: z.string().optional(),
    memberIds: z.array(z.string()).optional(),
  }))
  .handler(async ({ data: input, context }) => {
    const me = await getActiveMember(context.user?.id, input.sessionToken);
    const myBlocks = split(me.blockedIds);

    const validInvitees = async (ids: string[]) => {
      const out: string[] = [];
      for (const id of [...new Set(ids)]) {
        if (id === me.id || myBlocks.includes(id)) continue;
        const p = await zite.profiles.findOne({ id });
        if (!p || split(p.blockedIds).includes(me.id)) continue;
        if (p.bannedUntil && new Date(p.bannedUntil) > new Date()) continue;
        out.push(id);
      }
      return out;
    };

    if (input.action === 'create') {
      const name = (input.name || '').trim();
      if (!name) fail('Give your group a name.');
      const invitees = (await validInvitees(input.memberIds || [])).slice(0, MAX - 1);
      const g = await zite.groupChats.create({ record: { name, imageUrl: input.imageUrl || null, ownerId: me.id, memberIds: [me.id, ...invitees].join(',') } });
      if (invitees.length) await notify(invitees, `👥 ${me.displayName} added you to the group "${name}"`, `/chat?group=${g.id}`);
      return { id: g.id };
    }

    const g = input.id ? await zite.groupChats.findOne({ id: input.id }) : undefined;
    const members = split(g?.memberIds);
    if (!g || !members.includes(me.id)) fail('Group not found.');
    const isOwner = g!.ownerId === me.id;
    const ownerOnly = () => { if (!isOwner) fail('Only the group owner can do that.'); };

    switch (input.action) {
      case 'invite': {
        const add = (await validInvitees(input.memberIds || [])).filter((id) => !members.includes(id));
        if (members.length + add.length > MAX) fail(`Groups can have up to ${MAX} members.`);
        if (!add.length) fail('No one new to add.');
        await zite.groupChats.update({ id: g!.id, record: { memberIds: [...members, ...add].join(',') } });
        await notify(add, `👥 ${me.displayName} added you to the group "${g!.name}"`, `/chat?group=${g!.id}`);
        return { id: g!.id };
      }
      case 'leave': {
        const rest = members.filter((x) => x !== me.id);
        if (!rest.length) { await deleteGroup(g!.id); return {}; }
        await zite.groupChats.update({ id: g!.id, record: { memberIds: rest.join(','), ownerId: isOwner ? rest[0] : g!.ownerId } });
        return {};
      }
      case 'update': {
        ownerOnly();
        const name = input.name?.trim();
        if (input.name !== undefined && !name) fail('Name cannot be empty.');
        await zite.groupChats.update({ id: g!.id, record: { name: name ?? g!.name ?? null, imageUrl: input.imageUrl ?? g!.imageUrl ?? null } });
        return { id: g!.id };
      }
      case 'remove': {
        ownerOnly();
        const drop = input.memberIds || [];
        if (drop.includes(me.id)) fail('Use Leave to remove yourself.');
        await zite.groupChats.update({ id: g!.id, record: { memberIds: members.filter((x) => !drop.includes(x)).join(',') } });
        return { id: g!.id };
      }
      case 'delete': {
        ownerOnly();
        await deleteGroup(g!.id);
        return {};
      }
    }
    return {};
  });

export type GroupsInputType = NonNullable<Parameters<typeof groups>[0]>['data'];

async function deleteGroup(id: string) {
  for (;;) {
    const { records } = await zite.messages.findAll({ filters: { groupId: id }, limit: 500, fields: ['id'] });
    if (!records.length) break;
    for (const r of records) await zite.messages.delete({ id: r.id });
  }
  await zite.groupChats.delete({ id });
}
