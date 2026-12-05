import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Volume2, VolumeX } from 'lucide-react';
import { playHoldPulse, playWhisperRevealChord } from '../utils/whisperAudio';
import { PHRAI_LOGO_SRC } from './PhraiMotifs';

interface WhisperRevealStageProps {
  drawDateLabel: string;
  mode: 'personal' | 'random';
  displayName: string;
  soundMuted: boolean;
  onToggleSound: () => void;
  onComplete: () => void;
}

const HOLD_DURATION_MS = 1800;
const RING_RADIUS = 96;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const FLOATING_MOTES = [
  { x: 70, y: -42, delay: 0.05, size: 5, cyan: false },
  { x: 102, y: -16, delay: 0.2, size: 4, cyan: true },
  { x: 122, y: -48, delay: 0.35, size: 6, cyan: false },
  { x: 86, y: 14, delay: 0.5, size: 4, cyan: true },
  { x: 140, y: -24, delay: 0.65, size: 5, cyan: false },
];

export default function WhisperRevealStage({
  drawDateLabel,
  mode,
  displayName,
  soundMuted,
  onToggleSound,
  onComplete,
}: WhisperRevealStageProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [isHolding, setIsHolding] = useState(false);
  const [progress, setProgress] = useState(0);

  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const lastPulseStepRef = useRef<number>(-1);
  const completedRef = useRef<boolean>(false);

  const stopHolding = () => {
    setIsHolding(false);
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (!completedRef.current) {
      setProgress(0);
      lastPulseStepRef.current = -1;
    }
  };

  useEffect(() => {
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const triggerFinish = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setProgress(1);
    setIsHolding(false);
    playWhisperRevealChord(soundMuted);
    window.setTimeout(() => {
      onComplete();
    }, 180);
  };

  const startHolding = () => {
    if (completedRef.current) return;
    setIsHolding(true);
    startTimeRef.current = performance.now();
    lastPulseStepRef.current = 0;
    playHoldPulse(0, soundMuted);

    const tick = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const pct = Math.min(1, elapsed / HOLD_DURATION_MS);
      setProgress(pct);

      const step = Math.floor(pct * 5);
      if (step > lastPulseStepRef.current && step < 5) {
        lastPulseStepRef.current = step;
        playHoldPulse(pct, soundMuted);
      }

      if (pct >= 1) {
        triggerFinish();
      } else {
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
  };

  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - progress);

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
      className="relative overflow-hidden border border-[#E5C170]/45 bg-gradient-to-b from-[#1B133D] via-[#150F32] to-[#110C28] px-6 py-10 text-center text-[#F6F2E9] shadow-[0_18px_48px_rgba(4,2,14,0.65)] sm:px-10 sm:py-12"
      aria-live="polite"
    >
      {/* Shimmering gold top border sheen */}
      <div className="gold-shimmer-line pointer-events-none absolute inset-x-0 top-0 h-[2px]" aria-hidden="true" />

      {/* Sound Toggle in top-right corner of stage */}
      <button
        type="button"
        onClick={onToggleSound}
        className="absolute right-4 top-4 inline-flex items-center gap-1.5 border border-[#DFB45F]/35 bg-[#110C26]/75 px-2.5 py-1.5 text-[11px] text-[#F1CE7C] transition-colors hover:border-[#F5DC9B] hover:text-white"
      >
        {soundMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
        <span>{soundMuted ? 'ปิดเสียง' : 'เปิดเสียง'}</span>
      </button>

      {/* Interactive Hold Medallion */}
      <div className="relative mx-auto flex h-56 w-56 items-center justify-center">
        {/* Expanding spirit-cyan & gold whisper aura rings */}
        {[0, 0.45, 0.9].map((delay, idx) => (
          <motion.span
            key={idx}
            initial={{ scale: 0.86, opacity: isHolding ? 0.78 : 0.42 }}
            animate={{ scale: isHolding ? 1.56 : 1.36, opacity: 0 }}
            transition={{
              duration: isHolding ? 1.0 : 1.8,
              repeat: Infinity,
              delay,
              ease: 'easeOut',
            }}
            className={`pointer-events-none absolute inset-4 rounded-full border ${
              idx === 1 ? 'border-[#67E8F9]/60' : 'border-[#E8C472]/65'
            }`}
            aria-hidden="true"
          />
        ))}

        {/* Drifting gold & spirit-cyan stardust motes */}
        {FLOATING_MOTES.map((m, i) => (
          <motion.span
            key={i}
            initial={{ x: 26, y: 0, opacity: 0, scale: 0.5 }}
            animate={{
              x: m.x,
              y: m.y,
              opacity: isHolding ? [0, 1, 0] : [0, 0.65, 0],
              scale: [0.6, 1.15, 0.4],
            }}
            transition={{
              duration: isHolding ? 0.9 : 1.6,
              delay: m.delay,
              repeat: Infinity,
              ease: 'easeOut',
            }}
            style={{ width: m.size, height: m.size }}
            className={`pointer-events-none absolute rounded-full ${
              m.cyan ? 'bg-[#67E8F9]' : 'bg-[#FCEAB7]'
            }`}
            aria-hidden="true"
          />
        ))}

        {/* Radial Progress Ring SVG */}
        <svg
          viewBox="0 0 210 210"
          className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="whisperProgressGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#67E8F9" />
              <stop offset="45%" stopColor="#FCEAB7" />
              <stop offset="100%" stopColor="#DFB45F" />
            </linearGradient>
          </defs>
          <circle
            cx="105"
            cy="105"
            r={RING_RADIUS}
            fill="none"
            stroke="rgba(232, 196, 114, 0.2)"
            strokeWidth="4"
          />
          <circle
            cx="105"
            cy="105"
            r={RING_RADIUS}
            fill="none"
            stroke="url(#whisperProgressGold)"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={strokeDashoffset}
          />
        </svg>

        {/* Press-and-Hold Spirit Medallion Button */}
        <motion.button
          type="button"
          onPointerDown={startHolding}
          onPointerUp={stopHolding}
          onPointerLeave={stopHolding}
          onPointerCancel={stopHolding}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              triggerFinish();
            }
          }}
          animate={isHolding ? { scale: 0.95 } : { y: [0, -4, 0], scale: 1 }}
          transition={
            isHolding
              ? { duration: 0.15 }
              : { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
          }
          aria-label="กดค้าง 2 วินาทีเพื่อตั้งจิตเปิดโพยพรายกระซิบ"
          className="relative h-44 w-44 cursor-pointer select-none overflow-hidden rounded-full border-2 border-[#E8C472] bg-[#1A113A] shadow-[0_0_34px_rgba(103,232,249,0.28),0_0_28px_rgba(232,196,114,0.3)] touch-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FCEAB7]"
        >
          {!imgFailed ? (
            <img
              src={PHRAI_LOGO_SRC}
              alt="พรายกระซิบ"
              draggable={false}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="pointer-events-none h-full w-full scale-[1.52] object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center font-display text-2xl text-[#F1CE7C]">
              พรายกระซิบ
            </div>
          )}
        </motion.button>
      </div>

      {/* Hold Ritual Instruction & Instant Fallback */}
      <div className="mx-auto mt-5 max-w-md">
        <p className="text-xs tracking-wide text-[#F1CE7C]">
          งวดวันที่ {drawDateLabel}
        </p>
        <h2 className="mt-1.5 font-display text-2xl font-semibold text-white">
          {isHolding
            ? `กำลังรับเสียงกระซิบ... ${Math.round(progress * 100)}%`
            : 'ตั้งจิตแล้วกดค้างที่พรายกระซิบ 2 วินาที'}
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-[#C7C0DE] sm:text-sm">
          {mode === 'personal'
            ? `พร้อมเปิดโพยประจำงวดของคุณ${displayName} จากกระแสดาวจรและดิถีจันทร์`
            : 'พร้อมจับยามเสี่ยงทายเปิดโพยเลขมงคลทั้ง 3 หมวดรางวัล'}
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onPointerDown={startHolding}
            onPointerUp={stopHolding}
            onPointerLeave={stopHolding}
            onPointerCancel={stopHolding}
            className="gold-shimmer-btn select-none touch-none px-5 py-2.5 text-xs font-semibold text-[#120B26]"
          >
            {isHolding ? 'ค้างไว้สักครู่...' : 'กดค้าง 2 วินาที เพื่อเปิดโพย'}
          </button>

          <button
            type="button"
            onClick={triggerFinish}
            className="text-xs text-[#F1CE7C]/90 underline underline-offset-4 transition-colors hover:text-[#FFF0C4]"
          >
            แตะเปิดทันที
          </button>
        </div>
      </div>
    </motion.section>
  );
}
