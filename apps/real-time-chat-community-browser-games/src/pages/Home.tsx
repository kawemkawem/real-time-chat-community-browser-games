import { motion } from 'framer-motion';
import { SHARK } from '../lib/shared';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <motion.img
        src={SHARK}
        alt="Shark wearing blue sneakers"
        initial={{ opacity: 0, scale: 0.85, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: [0, -10, 0] }}
        transition={{ opacity: { duration: 0.6 }, scale: { duration: 0.6 }, y: { duration: 4, repeat: Infinity, ease: 'easeInOut' } }}
        className="shark-cutout w-[min(80vw,380px)]"
      />
      <motion.h1
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="font-display -mt-4 text-5xl text-white drop-shadow-[0_0_18px_hsl(199_95%_52%/0.45)] sm:text-6xl"
      >
        tralalero tralala
      </motion.h1>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45 }}
        className="mt-2 text-sm text-white/40">
        bad copy of tung lol
      </motion.p>
    </main>
  );
}
