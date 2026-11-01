import { useRef } from 'react';
import { motion, useAnimationControls } from 'framer-motion';
import { SHARK } from '../lib/shared';

export default function Home() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const sharkControls = useAnimationControls();
  const isAnimating = useRef(false);

  const playSharkSound = async () => {
    if (isAnimating.current) return;
    isAnimating.current = true;

    try {
      await sharkControls.start({ scale: 0.9, transition: { duration: 0.18, ease: 'easeOut' } });
      await new Promise((resolve) => window.setTimeout(resolve, 650));
      await sharkControls.start({ scale: 1, transition: { duration: 0.18, ease: 'easeOut' } });

      const audio = audioRef.current;
      if (audio) {
        audio.currentTime = 0;
        await audio.play();
      }
    } catch {
      // Playback can be blocked by browser audio settings; the shark remains usable.
    } finally {
      isAnimating.current = false;
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.85, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: [0, -10, 0] }}
        transition={{ opacity: { duration: 0.6 }, scale: { duration: 0.6 }, y: { duration: 4, repeat: Infinity, ease: 'easeInOut' } }}
      >
        <button
          type="button"
          onClick={playSharkSound}
          aria-label="Play the Tralalero Tralala sound"
          className="cursor-pointer rounded-full p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <motion.img
            src={SHARK}
            alt=""
            aria-hidden="true"
            animate={sharkControls}
            className="shark-cutout block w-[min(72vw,260px)]"
          />
        </button>
      </motion.div>
      <audio ref={audioRef} src="/tralalero-sound-effect.mp3" preload="auto" className="hidden" />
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
