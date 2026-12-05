import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { playDigitLockTick } from '../utils/whisperAudio';

interface RollingNumberDisplayProps {
  value: string;
  runId: number;
  size?: 'lg' | 'md';
  startDelayMs?: number;
  staggerMs?: number;
  soundMuted?: boolean;
  playTicks?: boolean;
}

export default function RollingNumberDisplay({
  value,
  runId,
  size = 'md',
  startDelayMs = 180,
  staggerMs = 140,
  soundMuted = true,
  playTicks = false,
}: RollingNumberDisplayProps) {
  const digits = value.split('');
  const [lockedCount, setLockedCount] = useState<number>(0);
  const [spinTick, setSpinTick] = useState<number>(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setLockedCount(digits.length);
      return;
    }

    setLockedCount(0);

    const spinInterval = window.setInterval(() => {
      setSpinTick((t) => t + 1);
    }, 52);

    const timers: number[] = [];
    digits.forEach((_, idx) => {
      const t = window.setTimeout(() => {
        setLockedCount((prev) => Math.max(prev, idx + 1));
        if (playTicks) {
          playDigitLockTick(soundMuted);
        }
      }, startDelayMs + (idx + 1) * staggerMs);
      timers.push(t);
    });

    const stopSpinTimer = window.setTimeout(() => {
      window.clearInterval(spinInterval);
    }, startDelayMs + digits.length * staggerMs + 120);
    timers.push(stopSpinTimer);

    return () => {
      window.clearInterval(spinInterval);
      timers.forEach((id) => window.clearTimeout(id));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, runId]);

  const tileClasses =
    size === 'lg'
      ? 'h-15 w-11 sm:h-20 sm:w-16 text-3xl sm:text-5xl'
      : 'h-12 w-10 sm:h-13 sm:w-11 text-xl sm:text-2xl';

  return (
    <div className="inline-flex items-center gap-1.5 sm:gap-2.5" aria-label={value}>
      {digits.map((targetDigit, idx) => {
        const isLocked = idx < lockedCount;
        const rollingDigit = String((spinTick + idx * 3) % 10);
        const shown = isLocked ? targetDigit : rollingDigit;

        return (
          <motion.span
            key={`${runId}-${idx}`}
            initial={false}
            animate={
              isLocked
                ? { scale: [1.09, 1], y: [-3, 0], opacity: 1 }
                : { scale: 1, y: 0, opacity: 0.65 }
            }
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className={`relative inline-flex items-center justify-center border font-mono font-bold tabular-nums transition-colors ${tileClasses} ${
              isLocked
                ? size === 'lg'
                  ? 'border-[#E8C472] bg-gradient-to-b from-[#261B50] to-[#140E2E] text-[#FCEBB8] shadow-[0_0_20px_rgba(232,196,114,0.25),inset_0_1px_0_rgba(255,240,196,0.35)]'
                  : 'border-[#DFB45F]/55 bg-gradient-to-b from-[#211845] to-[#150F30] text-[#F9F4E8] shadow-[inset_0_1px_0_rgba(255,240,196,0.2)]'
                : 'border-[#3B2F66] bg-[#110C26] text-[#7D74A3]'
            }`}
          >
            {shown}
          </motion.span>
        );
      })}
    </div>
  );
}
