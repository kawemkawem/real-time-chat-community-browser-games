export const RULES = [
  ['Be respectful', 'No harassment, hate speech, slurs, threats, or targeted bullying of anyone.'],
  ['Keep it clean', 'No NSFW, gore, or shocking images. Images you send must be safe for everyone.'],
  ['No spam', 'No flooding, excessive caps, chain messages, or unsolicited advertising.'],
  ['Protect privacy', "Never share anyone's personal info (addresses, phone numbers, real names) without consent."],
  ['Virtual coins only', 'Coins and casino games are just for fun. They have no real-world value and can never be bought, sold or traded for money.'],
  ['No cheating', 'Don\'t exploit bugs, use alt accounts, or automate the chat. Report bugs to staff instead.'],
  ['Listen to staff', 'Moderators can mute, kick, or ban for rule breaks. Appeal politely through staff, not in public chat.'],
  ['Use channels properly', 'Keep casino talk in #casino, games in #games, and announcements are staff-only.'],
  ['Report, don\'t retaliate', 'Use the report button on messages or users instead of starting drama.'],
];

export default function Terms() {
  return (
    <main className="mx-auto max-w-2xl px-5 pb-24 pt-24">
      <h1 className="font-display text-4xl text-primary">Terms of Service & Rules</h1>
      <p className="mt-2 text-muted-foreground">By creating an account you agree to the following community rules. Breaking them may result in a mute, kick, or ban.</p>
      <ol className="mt-8 space-y-4">
        {RULES.map(([t, d], i) => (
          <li key={t} className="rounded-xl border bg-card/70 p-4">
            <div className="font-semibold"><span className="mr-2 text-primary">{i + 1}.</span>{t}</div>
            <p className="mt-1 text-sm text-muted-foreground">{d}</p>
          </li>
        ))}
      </ol>
      <p className="mt-8 text-xs text-muted-foreground">Staff may update these rules at any time. Your account may be removed for serious or repeated violations.</p>
    </main>
  );
}
