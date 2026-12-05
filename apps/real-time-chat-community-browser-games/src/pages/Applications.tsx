import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { applications, poll, reports, type ApplicationsOutputType, type PollOutputType } from '../lib/api';
import { Button } from '@project/components/ui/button';
import { Textarea } from '@project/components/ui/textarea';
import { Badge } from '@project/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import { toast } from 'sonner';
import { errMsg, rank } from '../lib/shared';

const QUESTIONS = ['How old are you and what timezone are you in?', 'Why do you want to be a mod?', 'How would you handle someone spamming slurs in #general?', 'How active are you per week?'];
type Report = { id: string; reason?: string; reporterId?: string; targetId?: string; messageContent?: string; status?: string; created?: string };

export default function Applications() {
  const [data, setData] = useState<ApplicationsOutputType | null>(null);
  const [answers, setAnswers] = useState<string[]>(QUESTIONS.map(() => ''));
  const [profiles, setProfiles] = useState<PollOutputType['profiles']>([]);
  const [myRole, setMyRole] = useState<string>();
  const [reps, setReps] = useState<Report[]>([]);
  const name = (id?: string) => profiles.find((p) => p.id === id)?.displayName || 'unknown';

  const run = async (input: Parameters<typeof applications>[0]) => {
    try { setData(await applications(input)); if (input.action !== 'list') toast.success('Done'); } catch (e) { toast.error(errMsg(e)); }
  };
  useEffect(() => {
    run({ action: 'list' });
    poll({}).then((r) => {
      setProfiles(r.profiles); setMyRole(r.me.role);
      if (rank(r.me.role) >= 1) reports({ action: 'list' }).then((x) => setReps((x as { reports: Report[] }).reports));
    });
  }, []);
  const staff = rank(myRole) >= 1;

  const appsView = (
    <div className="space-y-3">
      {data?.applications.length === 0 && <p className="text-sm text-muted-foreground">No applications yet.</p>}
      {data?.applications.map((a) => (
        <div key={a.id} className="rounded-xl border bg-card/80 p-4">
          <div className="flex items-center justify-between"><span className="font-semibold">{name(a.applicantId)}</span>
            <Badge variant={a.status === 'Accepted' ? 'default' : a.status === 'Denied' ? 'destructive' : 'secondary'}>{a.status}</Badge></div>
          <pre className="mt-2 whitespace-pre-wrap font-sans text-sm text-muted-foreground">{a.answers}</pre>
          {data.canReview && a.status === 'Pending' && (
            <div className="mt-3 flex gap-2"><Button size="sm" onClick={() => run({ action: 'accept', id: a.id })}>Accept</Button><Button size="sm" variant="destructive" onClick={() => run({ action: 'deny', id: a.id })}>Deny</Button></div>
          )}
        </div>
      ))}
    </div>
  );

  return (
    <main className="mx-auto max-w-3xl px-5 pb-24 pt-24">
      <h1 className="font-display text-4xl">Mod Applications</h1>
      <Tabs defaultValue="apply" className="mt-6">
        <TabsList><TabsTrigger value="apply">Apply</TabsTrigger><TabsTrigger value="list">{staff ? 'Review' : 'My applications'}</TabsTrigger>{staff && <TabsTrigger value="reports">Reports ({reps.filter((r) => r.status === 'Open').length})</TabsTrigger>}</TabsList>
        <TabsContent value="apply" className="space-y-4">
          {QUESTIONS.map((q, i) => (
            <div key={q}><p className="mb-1 text-sm font-medium">{q}</p><Textarea value={answers[i]} onChange={(e) => setAnswers(answers.map((x, j) => (j === i ? e.target.value : x)))} /></div>
          ))}
          <Button disabled={answers.some((a) => a.trim().length < 3)} onClick={async () => {
            await run({ action: 'submit', answers: QUESTIONS.map((q, i) => `${q}\n→ ${answers[i]}`).join('\n\n') });
            setAnswers(QUESTIONS.map(() => ''));
          }}>Submit application</Button>
        </TabsContent>
        <TabsContent value="list">{appsView}</TabsContent>
        {staff && (
          <TabsContent value="reports" className="space-y-3">
            {reps.map((r) => (
              <div key={r.id} className="rounded-xl border bg-card/80 p-4 text-sm">
                <div className="flex justify-between"><span><b>{name(r.reporterId)}</b> reported <b>{name(r.targetId)}</b></span><Badge variant={r.status === 'Open' ? 'destructive' : 'secondary'}>{r.status}</Badge></div>
                <p className="mt-1">{r.reason}</p>
                {r.messageContent && <p className="mt-1 rounded bg-secondary p-2 text-muted-foreground">"{r.messageContent}"</p>}
                <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">{r.created && format(new Date(r.created), 'PPp')}
                  {r.status === 'Open' && <Button size="sm" variant="outline" onClick={async () => setReps(((await reports({ action: 'resolve', id: r.id })) as { reports: Report[] }).reports)}>Resolve</Button>}</div>
              </div>
            ))}
          </TabsContent>
        )}
      </Tabs>
    </main>
  );
}
