import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, Gamepad2, Home, MessageCircle, Coins, Trophy, ClipboardList, Settings, Plus, ScrollText } from 'lucide-react';
import { Toaster } from '@project/components/ui/sonner';
import { SHARK } from '../lib/shared';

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

export default function Shell() {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const chat = loc.pathname.startsWith('/chat');
  return (
    <div className="min-h-screen">
      {!chat && (
        <Link to="/" className="fixed left-5 top-4 z-40 flex items-center gap-2">
          <span className="font-display text-3xl text-primary drop-shadow-[0_0_12px_hsl(199_95%_52%/0.6)]">TT</span>
          <img src={SHARK} alt="" className="shark-cutout h-10 w-12 object-contain" />
        </Link>
      )}
      <Outlet />
      <div
        className="fixed bottom-4 left-4 z-50"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
      >
        <AnimatePresence>
          {open && (
            <motion.nav
              initial={{ opacity: 0, y: 12, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              className="mb-3 w-56 origin-bottom-left rounded-2xl border bg-popover/95 p-2 shadow-xl backdrop-blur"
            >
              {ITEMS.map(({ to, label, icon: Icon }) => (
                <Link key={to} to={to} onClick={() => setOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors hover:bg-accent hover:text-accent-foreground">
                  <Icon className="h-4 w-4 text-primary" /> {label}
                </Link>
              ))}
            </motion.nav>
          )}
        </AnimatePresence>
        <motion.button
          animate={{ rotate: open ? 45 : 0 }}
          onClick={() => setOpen((o) => !o)}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_0_24px_hsl(199_95%_52%/0.55)]"
          aria-label="Menu"
        >
          <Plus className="h-5 w-5" />
        </motion.button>
      </div>
      <Toaster position="bottom-right" />
    </div>
  );
}
