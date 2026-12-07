import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { AnimatePresence } from 'motion/react';
import { Check, Dices, ExternalLink, ShieldAlert, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import CommunityReviewsSection from './components/CommunityReviewsSection';
import ForecastResultView from './components/ForecastResultView';
import { CornerFiligree, PhraiLogoMark, PhraiPageBackdrop, WealthDivider } from './components/PhraiMotifs';
import SlipHistorySection from './components/SlipHistorySection';
import WhisperRevealStage from './components/WhisperRevealStage';
import {
  AppStatsData,
  recordSlipOpened,
  registerMemberVisit,
  subscribeToAppStats,
} from './lib/communityService';
import { auth, ensureAnonymousSession, googleProvider } from './lib/firebase';
import {
  copyTextSafe,
  detectInAppBrowser,
  getCleanPageUrl,
  openInExternalBrowser,
} from './utils/inAppBrowser';
import {
  deleteSavedSlip,
  loadSavedSlips,
  SavedSlipRecord,
  saveSlipToHistory,
  SlipCheckOutcome,
  updateSlipCheckOutcome,
} from './utils/slipHistory';
import {
  calculatePersonalForecast,
  formatThaiDateLabel,
  generatePureLuckDraw,
  getDaysInMonth,
  getUpcomingThaiLotteryDraws,
  LotteryForecastResult,
  THAI_MONTHS,
} from './utils/thaiAstrology';

const CURRENT_YEAR_BE = new Date().getFullYear() + 543;
const BIRTH_YEARS_BE = Array.from({ length: 82 }, (_, i) => CURRENT_YEAR_BE - 18 - i);
const DRAW_YEARS_BE = Array.from({ length: 8 }, (_, i) => CURRENT_YEAR_BE - 1 + i);
const DISCLAIMER_SESSION_KEY = 'phrai_krasip_disclaimer_accepted_v1';

function hasAcceptedDisclaimerInSession(): boolean {
  try {
    return window.sessionStorage.getItem(DISCLAIMER_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

function markDisclaimerAcceptedInSession(): void {
  try {
    window.sessionStorage.setItem(DISCLAIMER_SESSION_KEY, 'true');
  } catch {
    // Ignore storage limits in strict private modes
  }
}

function parseInitialDrawParts(iso: string): { day: number; month: number; yearBE: number } {
  const parts = iso.split('-').map((n) => parseInt(n, 10));
  if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
    return { day: parts[2], month: parts[1], yearBE: parts[0] + 543 };
  }
  const now = new Date();
  return { day: now.getDate(), month: now.getMonth() + 1, yearBE: now.getFullYear() + 543 };
}

export default function App() {
  const initialDraw = useMemo(() => {
    const upcoming = getUpcomingThaiLotteryDraws();
    return parseInitialDrawParts(upcoming[0]?.date ?? '2026-12-16');
  }, []);

  const [fullName, setFullName] = useState('');
  const [birthDay, setBirthDay] = useState<number>(15);
  const [birthMonth, setBirthMonth] = useState<number>(5);
  const [birthYearBE, setBirthYearBE] = useState<number>(2535);
  const [drawDay, setDrawDay] = useState<number>(initialDraw.day);
  const [drawMonth, setDrawMonth] = useState<number>(initialDraw.month);
  const [drawYearBE, setDrawYearBE] = useState<number>(initialDraw.yearBE);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [soundMuted, setSoundMuted] = useState<boolean>(false);

  // Firebase Auth (Anonymous + Optional Google) & Live Usage Stats
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [anonymousAuthDisabled, setAnonymousAuthDisabled] = useState<boolean>(false);
  const [appStats, setAppStats] = useState<AppStatsData>({
    totalUsers: 0,
    totalSlips: 0,
    totalReviews: 0,
    totalWins: 0,
  });

  const inAppInfo = useMemo(() => detectInAppBrowser(), []);
  const anonAttemptedRef = useRef<boolean>(false);
  const visitedUidsRef = useRef<Set<string>>(new Set());

  const maxDrawDay = getDaysInMonth(drawMonth, drawYearBE);
  const safeDrawDay = Math.min(drawDay, maxDrawDay);
  const drawDate = useMemo(() => {
    const yearAD = drawYearBE - 543;
    const m = String(drawMonth).padStart(2, '0');
    const d = String(safeDrawDay).padStart(2, '0');
    return `${yearAD}-${m}-${d}`;
  }, [drawYearBE, drawMonth, safeDrawDay]);

  const [savedSlips, setSavedSlips] = useState<SavedSlipRecord[]>(() => loadSavedSlips());
  const [pendingDrawISO, setPendingDrawISO] = useState<string>(drawDate);
  const [result, setResult] = useState<LotteryForecastResult | null>(null);
  const [runId, setRunId] = useState<number>(0);
  const [revealPhase, setRevealPhase] = useState<'idle' | 'whispering' | 'revealed'>('idle');
  const [isRolling, setIsRolling] = useState<boolean>(false);
  const [pendingConsentAction, setPendingConsentAction] = useState<{
    result: LotteryForecastResult;
    drawISO: string;
  } | null>(null);
  const [dismissedInAppBanner, setDismissedInAppBanner] = useState<boolean>(false);
  const [showIosBrowserGuide, setShowIosBrowserGuide] = useState<boolean>(false);
  const [copiedCleanUrl, setCopiedCleanUrl] = useState<boolean>(false);

  const resultSectionRef = useRef<HTMLDivElement | null>(null);
  const rollTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;

    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      if (!active) return;
      if (currentUser) {
        setUser(currentUser);
        setAuthReady(true);
        if (
          (currentUser.isAnonymous || currentUser.emailVerified) &&
          !visitedUidsRef.current.has(currentUser.uid)
        ) {
          visitedUidsRef.current.add(currentUser.uid);
          registerMemberVisit(currentUser).catch(() => {
            visitedUidsRef.current.delete(currentUser.uid);
          });
        }
      } else if (!anonAttemptedRef.current) {
        anonAttemptedRef.current = true;
        ensureAnonymousSession().catch((err: unknown) => {
          if (!active) return;
          const code =
            typeof err === 'object' && err !== null && 'code' in err
              ? String((err as { code?: unknown }).code)
              : '';
          if (code === 'auth/admin-restricted-operation' || code === 'auth/operation-not-allowed') {
            setAnonymousAuthDisabled(true);
          }
          setUser(null);
          setAuthReady(true);
        });
      } else {
        setUser(null);
        setAuthReady(true);
      }
    });
    const unsubStats = subscribeToAppStats((stats) => {
      setAppStats(stats);
    });
    return () => {
      active = false;
      unsubAuth();
      unsubStats();
      if (rollTimerRef.current) window.clearTimeout(rollTimerRef.current);
    };
  }, []);

  const handleGoogleSignIn = async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    if (
      cred.user &&
      (cred.user.isAnonymous || cred.user.emailVerified) &&
      !visitedUidsRef.current.has(cred.user.uid)
    ) {
      visitedUidsRef.current.add(cred.user.uid);
      await registerMemberVisit(cred.user);
    }
  };

  const handleGoogleSignOut = async () => {
    await signOut(auth);
    // Re-enter guest anonymous mode smoothly if available
    if (!anonymousAuthDisabled) {
      ensureAnonymousSession().catch(() => {});
    }
  };

  const maxDay = getDaysInMonth(birthMonth, birthYearBE);
  const safeDay = Math.min(birthDay, maxDay);

  const completeWhisperReveal = () => {
    if (!result) return;
    if (rollTimerRef.current) window.clearTimeout(rollTimerRef.current);

    setRevealPhase('revealed');
    setIsRolling(true);

    setSavedSlips(saveSlipToHistory(pendingDrawISO, result));
    if (user && (user.isAnonymous || user.emailVerified)) {
      recordSlipOpened(user).catch(() => {});
    }

    rollTimerRef.current = window.setTimeout(() => {
      setIsRolling(false);
    }, 1050);
  };

  const startWhisperFlow = (nextResult: LotteryForecastResult, targetDrawISO: string) => {
    if (rollTimerRef.current) window.clearTimeout(rollTimerRef.current);
    setResult(nextResult);
    setPendingDrawISO(targetDrawISO);
    setRunId((id) => id + 1);
    setRevealPhase('whispering');
    setIsRolling(false);

    window.setTimeout(() => {
      resultSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const requestWhisperFlow = (nextResult: LotteryForecastResult, targetDrawISO: string) => {
    if (hasAcceptedDisclaimerInSession()) {
      startWhisperFlow(nextResult, targetDrawISO);
      return;
    }
    setPendingConsentAction({ result: nextResult, drawISO: targetDrawISO });
  };

  const handleAcceptDisclaimer = () => {
    markDisclaimerAcceptedInSession();
    const action = pendingConsentAction;
    setPendingConsentAction(null);
    if (action) {
      startWhisperFlow(action.result, action.drawISO);
    }
  };

  const handleDeclineDisclaimer = () => {
    setPendingConsentAction(null);
  };

  useEffect(() => {
    if (!pendingConsentAction) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPendingConsentAction(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingConsentAction]);

  const handlePersonalSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setErrorMsg('กรุณากรอกชื่อ–นามสกุล หรือกดปุ่ม "เสี่ยงทายไม่ต้องกรอกข้อมูล"');
      return;
    }
    setErrorMsg('');
    const forecast = calculatePersonalForecast({
      fullName: fullName.trim(),
      birthDay: safeDay,
      birthMonth,
      birthYearBE,
      drawDate,
    });
    requestWhisperFlow(forecast, drawDate);
  };

  const handlePureRandom = () => {
    setErrorMsg('');
    const lucky = generatePureLuckDraw(drawDate);
    requestWhisperFlow(lucky, drawDate);
  };

  const handleSelectSavedSlip = (record: SavedSlipRecord) => {
    if (rollTimerRef.current) window.clearTimeout(rollTimerRef.current);
    setResult(record.result);
    setPendingDrawISO(record.drawDateISO);
    setRunId((id) => id + 1);
    setRevealPhase('revealed');
    setIsRolling(false);
    window.setTimeout(() => {
      resultSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleDeleteSavedSlip = (id: string) => {
    setSavedSlips(deleteSavedSlip(id));
  };

  const handleSaveCheckOutcome = (id: string, outcome: SlipCheckOutcome) => {
    setSavedSlips(updateSlipCheckOutcome(id, outcome));
  };

  const handleFocusForm = () => {
    document.getElementById('full-name')?.focus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleScrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const busy = isRolling;

  return (
    <div className="relative min-h-screen text-[#F6F2E9]">
      <PhraiPageBackdrop />

      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-20 border-b border-[#E5C170]/25 bg-[#100B24]/88 backdrop-blur-md">
        <div className="gold-shimmer-line pointer-events-none absolute inset-x-0 bottom-0 h-px opacity-55" aria-hidden="true" />
        <div className="mx-auto flex max-w-[1000px] items-center justify-between gap-8 px-5 py-3.5 sm:px-8">
          <a
            href="#top"
            className="inline-flex items-center gap-3 font-display text-xl font-semibold tracking-tight text-[#FAF6ED] whitespace-nowrap shrink-0 sm:text-2xl"
          >
            <PhraiLogoMark size={40} />
            <span className="gold-shimmer-text">พรายกระซิบ</span>
          </a>

          <nav aria-label="เมนูหลัก" className="hidden md:flex items-center gap-7 text-sm text-[#C7C0DE]">
            <button
              type="button"
              onClick={handleFocusForm}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#FCEAB7]"
            >
              คำนวณตามดวง
            </button>
            <button
              type="button"
              onClick={handlePureRandom}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#FCEAB7]"
            >
              เสี่ยงทายทันที
            </button>
            <button
              type="button"
              onClick={() => handleScrollTo('slip-history')}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#FCEAB7]"
            >
              ตรวจโพย
            </button>
            <button
              type="button"
              onClick={() => handleScrollTo('community-reviews')}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#FCEAB7]"
            >
              รีวิวผู้ใช้งาน
            </button>
          </nav>

          <button
            type="button"
            onClick={handlePureRandom}
            disabled={busy}
            className="gold-shimmer-btn whitespace-nowrap shrink-0 px-4 py-2 text-xs font-semibold text-[#120B26] disabled:opacity-50"
          >
            เสี่ยงทายไม่กรอกข้อมูล
          </button>
        </div>
      </header>

      {/* Main Clean Centered Stage */}
      <main id="top" className="relative z-10 mx-auto max-w-[1000px] px-5 py-10 sm:px-8 sm:py-14">
        {/* Quiet In-App Browser Helper Strip (shown only inside LINE / Facebook / IG WebView) */}
        {inAppInfo.isInApp && !dismissedInAppBanner && (
          <div className="mb-6 border border-[#E5C170]/35 bg-[#191238]/92 px-4 py-3 text-xs text-[#D5CFE8]">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start justify-between gap-2">
                <span>
                  คุณกำลังเปิดผ่านแอป <strong className="text-[#FCEAB7]">{inAppInfo.appName}</strong> — เปิดดูเลขและเขียนรีวิวแบบตั้งชื่อเล่นได้เลยทันที หรือเปิดในเบราว์เซอร์หลักเพื่อเซฟรูป 9:16 และล็อกอิน Google ได้เต็มรูปแบบ
                </span>
                <button
                  type="button"
                  onClick={() => setDismissedInAppBanner(true)}
                  aria-label="ซ่อนแถบแจ้งเตือน"
                  className="shrink-0 p-1 text-[#9E96BC] transition-colors hover:text-[#FCEAB7] sm:hidden"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    const launched = openInExternalBrowser(inAppInfo);
                    if (!launched) {
                      setShowIosBrowserGuide(true);
                      const ok = await copyTextSafe(getCleanPageUrl());
                      if (ok) {
                        setCopiedCleanUrl(true);
                        window.setTimeout(() => setCopiedCleanUrl(false), 3000);
                      }
                    }
                  }}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border border-[#E5C170]/55 bg-[#241A4E] px-3 py-1.5 text-xs font-medium text-[#FCEAB7] transition-colors hover:border-[#FCEAB7]"
                >
                  {copiedCleanUrl ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-300" />
                      <span>คัดลอกลิงก์แล้ว</span>
                    </>
                  ) : (
                    <>
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>
                        {inAppInfo.isIOS && inAppInfo.appName !== 'LINE'
                          ? 'วิธีเปิดใน Safari / คัดลอกลิงก์'
                          : 'เปิดใน Chrome / Safari'}
                      </span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setDismissedInAppBanner(true)}
                  aria-label="ซ่อนแถบแจ้งเตือน"
                  className="hidden shrink-0 p-1 text-[#9E96BC] transition-colors hover:text-[#FCEAB7] sm:inline-flex"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {showIosBrowserGuide && (
              <p className="mt-2.5 border-t border-[#E5C170]/20 pt-2.5 leading-relaxed text-[#FCEAB7]">
                แอป {inAppInfo.appName} บน iPhone บล็อกการเด้งออกอัตโนมัติ — กรุณาแตะปุ่ม <strong>••• มุมขวาบน</strong> (หรือปุ่มแชร์ด้านล่าง) แล้วเลือก <strong>&ldquo;เปิดในเบราว์เซอร์ภายนอก&rdquo;</strong>{' '}
                {copiedCleanUrl ? '(คัดลอกลิงก์เว็บให้แล้ว เผื่อนำไปวางใน Safari ครับ)' : 'หรือคัดลอกลิงก์ไปวางใน Safari ครับ'}
              </p>
            )}
          </div>
        )}

        {/* Refined Hero with Attached Phrai Krasip Emblem & Shimmering Gold */}
        <div className="mx-auto max-w-2xl text-center">
          <div className="mx-auto mb-5 flex justify-center">
            <PhraiLogoMark size={92} />
          </div>
          <p className="text-xs font-medium tracking-wide text-[#F1CE7C]">
            1 ดวง 1 โพยประจำงวด · เปิดดวงรับโชคลาภ เงินทองไหลมาเทมา
          </p>
          <WealthDivider />
          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            <span className="gold-shimmer-text whitespace-nowrap">กระซิบเลขมงคลเฉพาะตัว</span>{' '}
            <span className="whitespace-nowrap text-[#FAF6ED]">ตามดวงชะตาของคุณ</span>
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#C7C0DE] sm:text-base">
            <span>กรอกชื่อ–นามสกุล วันเกิด พ.ศ. และงวดที่ต้องการซื้อ หรือกดเสี่ยงทายทันที</span>
            <span className="mt-0.5 block">เพื่อตั้งจิตเปิดโพยเลขมงคลประจำงวดของคุณ</span>
          </p>
        </div>

        {/* Live Global Usage & Community Counter Strip */}
        <dl className="relative mt-8 grid grid-cols-2 divide-x divide-[#E5C170]/20 border border-[#E5C170]/30 bg-[#171133]/85 py-4 text-center backdrop-blur-sm sm:grid-cols-4">
          <div className="gold-shimmer-line pointer-events-none absolute inset-x-0 top-0 h-px opacity-75" aria-hidden="true" />
          <div className="px-3">
            <dt className="text-[11px] text-[#ABA3C7]">สมาชิกผู้ใช้งาน</dt>
            <dd className="mt-0.5 font-mono text-xl font-semibold text-[#FAF6ED] tabular-nums">
              {appStats.totalUsers.toLocaleString('th-TH')}
              <span className="ml-1 font-sans text-xs font-normal text-[#9D95BA]">คน</span>
            </dd>
          </div>
          <div className="px-3">
            <dt className="text-[11px] text-[#ABA3C7]">โพยที่เปิดแล้ว</dt>
            <dd className="mt-0.5 font-mono text-xl font-semibold text-[#F5DC9B] tabular-nums">
              {appStats.totalSlips.toLocaleString('th-TH')}
              <span className="ml-1 font-sans text-xs font-normal text-[#9D95BA]">โพย</span>
            </dd>
          </div>
          <div className="mt-3 border-t border-[#E5C170]/15 px-3 pt-3 sm:mt-0 sm:border-t-0 sm:pt-0">
            <dt className="text-[11px] text-[#ABA3C7]">รีวิวจากผู้ใช้งาน</dt>
            <dd className="mt-0.5 font-mono text-xl font-semibold text-[#FAF6ED] tabular-nums">
              {appStats.totalReviews.toLocaleString('th-TH')}
              <span className="ml-1 font-sans text-xs font-normal text-[#9D95BA]">รีวิว</span>
            </dd>
          </div>
          <div className="mt-3 border-t border-[#E5C170]/15 px-3 pt-3 sm:mt-0 sm:border-t-0 sm:pt-0">
            <dt className="text-[11px] text-[#ABA3C7]">รีวิวเข้าเป้า/ถูกรางวัล</dt>
            <dd className="mt-0.5 font-mono text-xl font-semibold text-[#67E8F9] tabular-nums">
              {appStats.totalWins.toLocaleString('th-TH')}
              <span className="ml-1 font-sans text-xs font-normal text-[#9D95BA]">ครั้ง</span>
            </dd>
          </div>
        </dl>

        {/* Clean Velvet-Indigo & Shimmering Gold Input Card */}
        <form
          onSubmit={handlePersonalSubmit}
          className="relative mt-7 border border-[#E5C170]/35 bg-[#161030]/92 p-6 shadow-[0_16px_44px_rgba(4,2,14,0.55)] backdrop-blur-sm sm:p-8"
          noValidate
        >
          <div className="gold-shimmer-line pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-90" aria-hidden="true" />
          <CornerFiligree position="tl" />
          <CornerFiligree position="tr" />

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* 1. Full Name */}
            <div className="md:col-span-2">
              <label htmlFor="full-name" className="block text-xs font-medium text-[#F5DC9B]">
                ชื่อ – นามสกุล
              </label>
              <input
                id="full-name"
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="เช่น ดวงดี มั่งคั่งทวีทรัพย์"
                className="mt-1.5 w-full border border-[#DFB45F]/32 bg-[#0E0A21] px-4 py-3 text-sm text-[#FAF6ED] placeholder:text-[#7F779F] focus:border-[#F5DC9B] focus:bg-[#130D2B] focus:outline-none"
              />
              {errorMsg && <p className="mt-1.5 text-xs text-rose-300">{errorMsg}</p>}
            </div>

            {/* 2. Birth Date (Thai Buddhist Era พ.ศ.) */}
            <div>
              <span className="block text-xs font-medium text-[#F5DC9B]">
                วัน / เดือน / ปีเกิด (พ.ศ.)
              </span>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                <select
                  aria-label="วันเกิด"
                  value={safeDay}
                  onChange={(e) => setBirthDay(parseInt(e.target.value, 10))}
                  className="border border-[#DFB45F]/32 bg-[#0E0A21] px-3 py-3 font-mono text-sm text-[#FAF6ED] tabular-nums focus:border-[#F5DC9B] focus:bg-[#130D2B] focus:outline-none"
                >
                  {Array.from({ length: maxDay }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={d} className="bg-[#161030] text-[#FAF6ED]">
                      {d}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="เดือนเกิด"
                  value={birthMonth}
                  onChange={(e) => setBirthMonth(parseInt(e.target.value, 10))}
                  className="border border-[#DFB45F]/32 bg-[#0E0A21] px-2.5 py-3 text-sm text-[#FAF6ED] focus:border-[#F5DC9B] focus:bg-[#130D2B] focus:outline-none"
                >
                  {THAI_MONTHS.map((mName, idx) => (
                    <option key={mName} value={idx + 1} className="bg-[#161030] text-[#FAF6ED]">
                      {mName}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="ปี พ.ศ. เกิด"
                  value={birthYearBE}
                  onChange={(e) => setBirthYearBE(parseInt(e.target.value, 10))}
                  className="border border-[#DFB45F]/32 bg-[#0E0A21] px-2.5 py-3 font-mono text-sm text-[#FAF6ED] tabular-nums focus:border-[#F5DC9B] focus:bg-[#130D2B] focus:outline-none"
                >
                  {BIRTH_YEARS_BE.map((yBE) => (
                    <option key={yBE} value={yBE} className="bg-[#161030] text-[#FAF6ED]">
                      {yBE}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 3. Draw Date (Manual Thai Buddhist Era พ.ศ.) */}
            <div>
              <span className="block text-xs font-medium text-[#F5DC9B]">
                วันที่ออกรางวัลของงวดที่จะซื้อ (พ.ศ.)
              </span>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                <select
                  aria-label="วันออกรางวัล"
                  value={safeDrawDay}
                  onChange={(e) => setDrawDay(parseInt(e.target.value, 10))}
                  className="border border-[#DFB45F]/32 bg-[#0E0A21] px-3 py-3 font-mono text-sm text-[#FAF6ED] tabular-nums focus:border-[#F5DC9B] focus:bg-[#130D2B] focus:outline-none"
                >
                  {Array.from({ length: maxDrawDay }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={d} className="bg-[#161030] text-[#FAF6ED]">
                      {d}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="เดือนออกรางวัล"
                  value={drawMonth}
                  onChange={(e) => setDrawMonth(parseInt(e.target.value, 10))}
                  className="border border-[#DFB45F]/32 bg-[#0E0A21] px-2.5 py-3 text-sm text-[#FAF6ED] focus:border-[#F5DC9B] focus:bg-[#130D2B] focus:outline-none"
                >
                  {THAI_MONTHS.map((mName, idx) => (
                    <option key={mName} value={idx + 1} className="bg-[#161030] text-[#FAF6ED]">
                      {mName}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="ปี พ.ศ. ออกรางวัล"
                  value={drawYearBE}
                  onChange={(e) => setDrawYearBE(parseInt(e.target.value, 10))}
                  className="border border-[#DFB45F]/32 bg-[#0E0A21] px-2.5 py-3 font-mono text-sm text-[#FAF6ED] tabular-nums focus:border-[#F5DC9B] focus:bg-[#130D2B] focus:outline-none"
                >
                  {DRAW_YEARS_BE.map((yBE) => (
                    <option key={yBE} value={yBE} className="bg-[#161030] text-[#FAF6ED]">
                      {yBE}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Action Buttons & Quiet Sound Control */}
          <div className="mt-7 border-t border-[#E5C170]/20 pt-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="submit"
                disabled={busy}
                className="gold-shimmer-btn inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap px-6 py-3.5 text-sm font-semibold text-[#120B26] disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4 text-[#120B26]" />
                <span>ให้พรายกระซิบคำนวณตามดวง</span>
              </button>

              <button
                type="button"
                onClick={handlePureRandom}
                disabled={busy}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap border border-[#E5C170]/55 bg-[#201744]/85 px-6 py-3.5 text-sm font-medium text-[#FCEAB7] transition-colors hover:border-[#FCEAB7] hover:bg-[#2A1E57] disabled:opacity-60"
              >
                <Dices className="h-4 w-4 text-[#E8C472]" />
                <span>เสี่ยงทายไม่ต้องกรอกข้อมูล</span>
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#A39BC0]">
              <span>1 ดวง 1 โพยประจำงวด (โหมดผูกดวงจะให้เลขชุดเดิมตลอดงวด ไม่เปลี่ยนมั่ว)</span>
              <button
                type="button"
                onClick={() => setSoundMuted((m) => !m)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 text-[#C7C0DE] transition-colors hover:text-[#FCEAB7]"
              >
                {soundMuted ? (
                  <VolumeX className="h-3.5 w-3.5 text-[#857CA6]" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 text-[#E8C472]" />
                )}
                <span>{soundMuted ? 'เสียงเอฟเฟกต์: ปิด' : 'เสียงเอฟเฟกต์: เปิด'}</span>
              </button>
            </div>
          </div>
        </form>

        {/* Result & Hold-to-Whisper Animation Stage */}
        <div ref={resultSectionRef} className="mt-10 scroll-mt-24">
          <AnimatePresence mode="wait">
            {revealPhase === 'whispering' && result ? (
              <WhisperRevealStage
                key={`whisper-${runId}`}
                drawDateLabel={result.drawDateLabel}
                mode={result.mode}
                displayName={result.displayName}
                soundMuted={soundMuted}
                onToggleSound={() => setSoundMuted((m) => !m)}
                onComplete={completeWhisperReveal}
              />
            ) : revealPhase === 'revealed' && result ? (
              <ForecastResultView
                key={`slip-${runId}`}
                result={result}
                runId={runId}
                isRolling={isRolling}
                soundMuted={soundMuted}
                onRerollRandom={handlePureRandom}
              />
            ) : (
              <div
                key="empty"
                className="relative border border-dashed border-[#E5C170]/35 bg-[#161030]/78 px-6 py-12 text-center backdrop-blur-sm"
              >
                <div className="mx-auto flex justify-center">
                  <PhraiLogoMark size={52} />
                </div>
                <p className="mt-4 font-display text-lg font-medium text-[#FAF6ED]">
                  พร้อมเปิดโพยพรายกระซิบประจำงวด
                </p>
                <p className="mt-1.5 text-xs text-[#ABA3C7] sm:text-sm">
                  เลขมงคล (1 ชุด) · เลขมงคล 3 ตัวหน้า (2 ชุด) · เลขมงคล 3 ตัวท้าย (2 ชุด) · เลขมงคล 2 ตัว (2 ชุด)
                </p>
              </div>
            )}
          </AnimatePresence>
        </div>

        {/* Saved Slips & Post-Draw Prize Verification */}
        <div className="mt-10">
          <SlipHistorySection
            slips={savedSlips}
            soundMuted={soundMuted}
            onSelectSlip={handleSelectSavedSlip}
            onDeleteSlip={handleDeleteSavedSlip}
            onSaveCheckOutcome={handleSaveCheckOutcome}
          />
        </div>

        {/* Live Community Reviews & Member Interactions */}
        <div className="mt-10">
          <CommunityReviewsSection
            user={user}
            authReady={authReady}
            anonymousAuthDisabled={anonymousAuthDisabled}
            inAppInfo={inAppInfo}
            defaultDrawLabel={formatThaiDateLabel(drawDate)}
            onSignIn={handleGoogleSignIn}
            onSignOut={handleGoogleSignOut}
          />
        </div>

        {/* Clean Footer */}
        <footer className="mt-14 border-t border-[#E5C170]/22 pt-6 text-center text-xs text-[#9E96BC]">
          พรายกระซิบ · แนวทางเลขมงคลตามหลักโหราศาสตร์ไทยและดวงชะตา · จัดทำขึ้นเพื่อความบันเทิงและเป็นแนวทางประกอบการตัดสินใจเท่านั้น ไม่สนับสนุนการพนันหรือสิ่งผิดกฎหมายทุกชนิด โปรดใช้วิจารณญาณ
        </footer>
      </main>

      {/* Once-per-Session Disclaimer Consent Modal */}
      {pendingConsentAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060411]/82 p-5 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="disclaimer-modal-title"
          onClick={handleDeclineDisclaimer}
        >
          <div
            className="relative w-full max-w-md border border-[#E5C170]/55 bg-[#161030] p-6 shadow-[0_24px_64px_rgba(2,1,10,0.82)] sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="gold-shimmer-line pointer-events-none absolute inset-x-0 top-0 h-[2px]" aria-hidden="true" />
            <CornerFiligree position="tl" />
            <CornerFiligree position="tr" />

            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#E5C170]/45 bg-[#201744] text-[#FCEAB7]">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[11px] font-medium tracking-wide text-[#F1CE7C]">
                  ข้อตกลงก่อนเปิดดูเลขมงคล
                </p>
                <h2
                  id="disclaimer-modal-title"
                  className="font-display text-lg font-semibold text-[#FAF6ED]"
                >
                  โปรดอ่านและรับทราบเงื่อนไข
                </h2>
              </div>
            </div>

            <p className="mt-4 border-y border-[#E5C170]/18 py-4 text-sm leading-relaxed text-[#E2DCF0]">
              โปรแกรมนี้จัดทำขึ้นเพื่อความบันเทิงและเป็นแนวทางประกอบการตัดสินใจเท่านั้น ไม่ใช่การบอกใบ้เลขรางวัลที่ถูกต้อง ไม่มีการรับประกันผล และไม่สนับสนุนการพนันหรือสิ่งผิดกฎหมายทุกชนิด โปรดใช้วิจารณญาณ
            </p>

            <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={handleDeclineDisclaimer}
                className="border border-[#E5C170]/35 bg-[#100B24] px-5 py-2.5 text-sm font-medium text-[#C7C0DE] transition-colors hover:border-[#F5DC9B]/60 hover:text-[#FAF6ED]"
              >
                ปฏิเสธ
              </button>
              <button
                type="button"
                onClick={handleAcceptDisclaimer}
                autoFocus
                className="gold-shimmer-btn px-6 py-2.5 text-sm font-semibold text-[#120B26]"
              >
                รับทราบ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
