import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from '@tanstack/react-router';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, Gamepad2, Home, MessageCircle, Coins, Trophy, ClipboardList, Settings, Plus, ScrollText, ShieldCheck } from 'lucide-react';
import { useAuth } from 'zitejs/auth';
import { poll, getUsernameSession } from '../lib/api';
import { getSiteUpdateStatus } from '../functions/siteUpdate.functions';
import { SHARK, rank } from '../lib/shared';

const ITEMS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/games', label: 'Games', icon: Gamepad2 },
  { to: '/chat', label: 'Chat', icon: MessageCircle },
  { to: '/casino', label: 'Casino', icon: Coins },
  { to: '/applications', label: 'Mod Applications', icon: ClipboardList },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/terms', label: 'Rules', icon: ScrollText },
  { to: '/ai', label: 'Speak to AI', icon: Bot },
];

export default function Shell({ initialRefreshAt }: { initialRefreshAt: string | null }) {
  const [open, setOpen] = useState(false);
  const [isStaff, setIsStaff] = useState(false);
  const [snow, setSnow] = useState(true);
  const [refreshAt, setRefreshAt] = useState<number | null>(() => initialRefreshAt ? new Date(initialRefreshAt).getTime() : null);
  const [secondsLeft, setSecondsLeft] = useState(5);
  const loc = useLocation();
  const { user } = useAuth();
  const chat = loc.pathname.startsWith('/chat');

  useEffect(() => {
    const syncSnow = (event?: Event) => {
      const enabled = event instanceof CustomEvent ? event.detail : localStorage.getItem('holiday-snow') !== 'off';
      setSnow(Boolean(enabled));
      document.body.classList.toggle('snow-enabled', Boolean(enabled));
    };
    syncSnow();
    const onSnow = (event: Event) => syncSnow(event);
    window.addEventListener('holiday-snow-change', onSnow);
    return () => window.removeEventListener('holiday-snow-change', onSnow);
  }, []);

  useEffect(() => {
    if (initialRefreshAt) return;
    let stopped = false;
    let timer: number | undefined;
    const checkForUpdate = async () => {
      try {
        const update = await getSiteUpdateStatus();
        const time = update.refreshAt ? new Date(update.refreshAt).getTime() : 0;
        if (!stopped && time > Date.now()) { setRefreshAt(time); return; }
      } catch { /* retry on the next check */ }
      if (!stopped) timer = window.setTimeout(checkForUpdate, 1000);
    };
    timer = window.setTimeout(checkForUpdate, 1000);
    return () => { stopped = true; if (timer !== undefined) window.clearTimeout(timer); };
  }, [initialRefreshAt]);

  useEffect(() => {
    if (refreshAt === null) return;
    const tick = () => {
      const remaining = refreshAt - Date.now();
      if (remaining <= 0) { window.location.reload(); return; }
      setSecondsLeft(Math.min(5, Math.ceil(remaining / 1000)));
    };
    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [refreshAt]);

  useEffect(() => {
    let live = true;
    if (!user && !getUsernameSession()) { setIsStaff(false); return; }
    poll({}).then((result) => { if (live) setIsStaff(rank(result.me.role) >= 1); }).catch(() => { if (live) setIsStaff(false); });
    return () => { live = false; };
  }, [user?.id, loc.pathname]);

  return (
    <div className="min-h-screen">
      {!chat && <div className="fixed left-5 top-4 z-40 flex items-center gap-2">
        <Link to="/" className="relative flex items-center gap-2">
          <span className="font-display text-3xl text-primary drop-shadow-[0_0_12px_hsl(0_76%_53%/0.45)]">TT</span><span aria-hidden="true" className="absolute -right-1 -top-2 rotate-12 text-sm">🎅</span>
          <img src={SHARK} alt="" className="shark-cutout h-10 w-12 object-contain" />
        </Link>
        {isStaff && <Link to="/mod" aria-label="Open moderation panel" title="Moderation panel" className="rounded-lg border border-sky-400/40 bg-sky-500/15 p-2 text-sky-300 shadow-md transition hover:bg-sky-500/25"><ShieldCheck className="h-5 w-5" /></Link>}
      </div>}
      <Outlet />
      <div className="fixed bottom-4 left-4 z-50" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
        <AnimatePresence>
          {open && <motion.nav initial={{ opacity: 0, y: 12, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.95 }} transition={{ type: 'spring', stiffness: 380, damping: 28 }} className="mb-3 w-56 origin-bottom-left rounded-2xl border bg-popover/95 p-2 shadow-xl backdrop-blur">
            {ITEMS.map(({ to, label, icon: Icon }) => <Link key={to} to={to} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors hover:bg-accent hover:text-accent-foreground"><Icon className="h-4 w-4 text-primary" /> {label}</Link>)}
            {isStaff && <Link to="/mod" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-sky-300 transition-colors hover:bg-accent"><ShieldCheck className="h-4 w-4" /> Moderation panel</Link>}
            <button onClick={() => { const next = !snow; setSnow(next); localStorage.setItem('holiday-snow', next ? 'on' : 'off'); document.body.classList.toggle('snow-enabled', next); window.dispatchEvent(new CustomEvent('holiday-snow-change', { detail: next })); setOpen(false); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm text-muted-foreground hover:bg-accent">❄️ {snow ? 'Turn snow off' : 'Turn snow on'}</button>
          </motion.nav>}
        </AnimatePresence>
        <motion.button animate={{ rotate: open ? 45 : 0 }} onClick={() => setOpen((o) => !o)} className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_0_24px_hsl(0_76%_53%/0.45)]" aria-label="Menu"><Plus className="h-5 w-5" /></motion.button>
      </div>
      {refreshAt !== null && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background/85 p-5 backdrop-blur-sm" role="alertdialog" aria-live="assertive" aria-modal="true">
        <div className="w-full max-w-sm rounded-2xl border bg-card p-7 text-center shadow-2xl">
          <img src={SHARK} alt="Tralalero Tralala shark" className="shark-cutout mx-auto mb-4 h-28 w-36 object-contain" />
          <p className="text-lg font-semibold">This site is about to update in {secondsLeft} seconds. Please hold on.</p>
        </div>
      </div>}
    </div>
  );
}
