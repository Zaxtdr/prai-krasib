import { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Compass, Copy, Dices, Share2, ShieldCheck, Shirt, Sparkles } from 'lucide-react';
import { downloadStoryCardPng } from '../utils/exportSlipImage';
import { LotteryForecastResult } from '../utils/thaiAstrology';
import { CornerFiligree, PhraiLogoMark } from './PhraiMotifs';
import RollingNumberDisplay from './RollingNumberDisplay';

interface ForecastResultViewProps {
  result: LotteryForecastResult;
  runId: number;
  isRolling: boolean;
  soundMuted: boolean;
  onRerollRandom: () => void;
}

export default function ForecastResultView({
  result,
  runId,
  isRolling,
  soundMuted,
  onRerollRandom,
}: ForecastResultViewProps) {
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);

  const handleCopyAll = () => {
    const lines = [
      `พรายกระซิบ — ${result.displayName}`,
      `งวดวันที่ ${result.drawDateLabel} (วัน${result.guide.drawWeekdayName} ${result.guide.lunarPhaseLabel})`,
      `เลขมงคล (6 ตัว): ${result.firstPrize6}`,
      `เลขมงคล 3 ตัวหน้า: ${result.frontThree[0]} / ${result.frontThree[1]}`,
      `เลขมงคล 3 ตัวท้าย: ${result.backThree[0]} / ${result.backThree[1]}`,
      `เลขมงคล 2 ตัว: ${result.backTwo[0]} / ${result.backTwo[1]}`,
      `เลขเด่น: ${result.coreDigits.join(' · ')} | เลขรอง: ${result.secondaryDigits.join(' · ')}`,
      `สีมงคลประจำงวด: ${result.guide.luckyColors.join(', ')}`,
    ].join('\n');

    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(lines).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleExportStory = async () => {
    setExporting(true);
    try {
      await downloadStoryCardPng(result);
    } finally {
      setExporting(false);
    }
  };

  const reverseTwo = (num: string) => num.split('').reverse().join('');

  return (
    <motion.div
      key={runId}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-8"
    >
      {/* Auspicious Lottery Slip Card ("โพยพรายกระซิบ") */}
      <section className="relative overflow-hidden border border-[#E5C170]/45 bg-[#161030]/95 shadow-[0_18px_48px_rgba(4,2,14,0.62)]">
        <div className="gold-shimmer-line pointer-events-none absolute inset-x-0 top-0 h-[2px]" aria-hidden="true" />

        {/* Royal Indigo-Gold Header Strip with Two-Line Owner Name Layout */}
        <div className="border-b border-[#E5C170]/28 bg-gradient-to-r from-[#1E1442] via-[#24184E] to-[#1A123A] px-6 py-5 text-[#FAF6ED] sm:px-9 sm:py-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="hidden sm:block">
                <PhraiLogoMark size={60} />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#F1CE7C]">
                  <span>พรายกระซิบ</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    งวดวัน{result.guide.drawWeekdayName}ที่ {result.drawDateLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{result.guide.lunarPhaseLabel}</span>
                </div>

                {/* Clean 2-Line Split: Label on Line 1, Full Name on Line 2 */}
                {result.mode === 'personal' ? (
                  <div className="mt-2">
                    <p className="text-xs font-medium tracking-wide text-[#F5DC9B]">
                      โพยเลขมงคลของ
                    </p>
                    <h2 className="mt-0.5 font-display text-2xl font-semibold leading-snug text-white sm:text-[28px] [text-wrap:balance]">
                      คุณ{result.displayName}
                    </h2>
                  </div>
                ) : (
                  <div className="mt-2">
                    <p className="text-xs font-medium tracking-wide text-[#F5DC9B]">
                      โพยเสี่ยงทายเปิดดวง
                    </p>
                    <h2 className="mt-0.5 font-display text-2xl font-semibold leading-snug text-white sm:text-[28px]">
                      รับโชคประจำงวด
                    </h2>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
              {result.mode === 'random' && (
                <button
                  type="button"
                  onClick={onRerollRandom}
                  disabled={isRolling}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border border-[#E5C170]/50 bg-[#271C54] px-3.5 py-2 text-xs font-medium text-[#FCEAB7] transition-colors hover:border-[#FCEAB7] hover:bg-[#322469] disabled:opacity-50"
                >
                  <Dices className="h-3.5 w-3.5" />
                  <span>เสี่ยงทายอีกครั้ง</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleExportStory}
                disabled={isRolling || exporting}
                className="gold-shimmer-btn inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 px-3.5 py-2 text-xs font-semibold text-[#120B26] disabled:opacity-50"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>{exporting ? 'กำลังสร้างรูป...' : 'แชร์ / บันทึก Story 9:16'}</span>
              </button>
              <button
                type="button"
                onClick={handleCopyAll}
                disabled={isRolling}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border border-[#E5C170]/35 bg-[#120C29]/75 px-3.5 py-2 text-xs font-medium text-[#FAF6ED] transition-colors hover:border-[#F5DC9B] hover:text-[#FCEAB7] disabled:opacity-50"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-300" />
                    <span>คัดลอกแล้ว</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>คัดลอกเลข</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Sacred Scarcity Bar */}
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 border-b border-[#E5C170]/18 bg-[#110C26]/90 px-5 py-2.5 text-xs text-[#C7C0DE]">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#E8C472]" />
          {result.mode === 'personal' ? (
            <span>
              <strong className="font-semibold text-[#FCEAB7]">1 ดวง 1 โพยประจำงวด</strong>
              {' · '}เลขชุดนี้ผูกเฉพาะดวงของคุณตลอดงวดวันที่ {result.drawDateLabel} (บันทึกไว้ในประวัติตรวจโพยแล้ว)
            </span>
          ) : (
            <span>
              <strong className="font-semibold text-[#FCEAB7]">โหมดเสี่ยงทายอิสระ</strong>
              {' · '}สุ่มใหม่ได้ตามต้องการ และบันทึกไว้ในประวัติตรวจโพยอัตโนมัติ
            </span>
          )}
        </div>

        {/* Engine 1 Focal Anchor: 6-Digit First Prize */}
        <div className="relative px-6 py-9 text-center sm:px-10 sm:py-10">
          <CornerFiligree position="tl" />
          <CornerFiligree position="tr" />

          <p className="text-xs font-semibold tracking-wide text-[#F1CE7C]">
            เลขมงคล · เลข 6 ตัวแนะนำ (1 ชุด)
          </p>
          <div className="mt-4 flex justify-center">
            <RollingNumberDisplay
              value={result.firstPrize6}
              runId={runId}
              size="lg"
              startDelayMs={110}
              staggerMs={125}
              soundMuted={soundMuted}
              playTicks={true}
            />
          </div>
          <p className="mt-4 text-xs text-[#B7B0CE]">
            {isRolling ? 'กำลังเปิดกระแสตัวเลขประจำงวด...' : result.whisperQuote}
          </p>
        </div>

        {/* Ticket Perforation Divider */}
        <div className="relative flex items-center px-6 sm:px-10" aria-hidden="true">
          <span className="absolute -left-3 h-6 w-6 rounded-full border border-[#E5C170]/40 bg-[#120D29]" />
          <div className="w-full border-t border-dashed border-[#E5C170]/35" />
          <span className="absolute -right-3 h-6 w-6 rounded-full border border-[#E5C170]/40 bg-[#120D29]" />
        </div>

        {/* Engine 2 & Engine 3: 3-Column Secondary Lottery Sets */}
        <div className="relative grid grid-cols-1 gap-8 px-6 py-8 sm:px-10 md:grid-cols-3 md:divide-x md:divide-[#E5C170]/18">
          <CornerFiligree position="bl" />
          <CornerFiligree position="br" />

          {/* Front 3 Digits */}
          <div className="flex flex-col items-center text-center md:px-4">
            <h3 className="font-display text-base font-semibold text-[#FCEAB7]">เลขมงคล 3 ตัวหน้า</h3>
            <p className="mt-0.5 text-xs text-[#9E96BC]">จำนวน 2 ชุด · กระแสดาวนำโชค</p>
            <div className="mt-4 space-y-3">
              <div>
                <RollingNumberDisplay
                  value={result.frontThree[0]}
                  runId={runId}
                  size="md"
                  startDelayMs={340}
                  staggerMs={100}
                />
              </div>
              <div>
                <RollingNumberDisplay
                  value={result.frontThree[1]}
                  runId={runId}
                  size="md"
                  startDelayMs={470}
                  staggerMs={100}
                />
              </div>
            </div>
          </div>

          {/* Back 3 Digits */}
          <div className="flex flex-col items-center text-center border-t border-[#E5C170]/18 pt-6 md:border-t-0 md:px-4 md:pt-0">
            <h3 className="font-display text-base font-semibold text-[#FCEAB7]">เลขมงคล 3 ตัวท้าย</h3>
            <p className="mt-0.5 text-xs text-[#9E96BC]">จำนวน 2 ชุด · กฎตรีโกณธาตุ</p>
            <div className="mt-4 space-y-3">
              <div>
                <RollingNumberDisplay
                  value={result.backThree[0]}
                  runId={runId}
                  size="md"
                  startDelayMs={440}
                  staggerMs={100}
                />
              </div>
              <div>
                <RollingNumberDisplay
                  value={result.backThree[1]}
                  runId={runId}
                  size="md"
                  startDelayMs={570}
                  staggerMs={100}
                />
              </div>
            </div>
          </div>

          {/* Back 2 Digits */}
          <div className="flex flex-col items-center text-center border-t border-[#E5C170]/18 pt-6 md:border-t-0 md:px-4 md:pt-0">
            <h3 className="font-display text-base font-semibold text-[#FCEAB7]">เลขมงคล 2 ตัว</h3>
            <p className="mt-0.5 text-xs text-[#9E96BC]">จำนวน 2 ชุด · คู่ดาวสมพงษ์</p>
            <div className="mt-4 space-y-3">
              <div className="flex flex-col items-center">
                <RollingNumberDisplay
                  value={result.backTwo[0]}
                  runId={runId}
                  size="md"
                  startDelayMs={540}
                  staggerMs={110}
                />
                {!isRolling && (
                  <span className="mt-1 font-mono text-[11px] text-[#9E96BC] tabular-nums">
                    กันกลับ {reverseTwo(result.backTwo[0])}
                  </span>
                )}
              </div>
              <div className="flex flex-col items-center">
                <RollingNumberDisplay
                  value={result.backTwo[1]}
                  runId={runId}
                  size="md"
                  startDelayMs={660}
                  staggerMs={110}
                />
                {!isRolling && (
                  <span className="mt-1 font-mono text-[11px] text-[#9E96BC] tabular-nums">
                    กันกลับ {reverseTwo(result.backTwo[1])}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Quiet Bottom Strip Showing Core + Secondary Digits */}
        <div className="border-t border-[#E5C170]/22 bg-[#110C26]/95 px-6 py-3.5 text-center text-xs text-[#C7C0DE] sm:px-10">
          <span>
            เลขเด่นประจำงวด{' '}
            <strong className="font-mono font-semibold text-[#FCEAB7] tabular-nums">
              {result.coreDigits.join(' · ')}
            </strong>
          </span>
          <span className="mx-3 text-[#4F447A]" aria-hidden="true">
            |
          </span>
          <span>
            เลขรองเสริมมิติ{' '}
            <strong className="font-mono font-semibold text-[#67E8F9] tabular-nums">
              {result.secondaryDigits.join(' · ')}
            </strong>
          </span>
          {result.avoidDigit !== null && (
            <>
              <span className="mx-3 text-[#4F447A]" aria-hidden="true">
                |
              </span>
              <span>
                เลี่ยงกาลกิณี{' '}
                <strong className="font-mono font-semibold text-rose-300 tabular-nums">
                  {result.avoidDigit}
                </strong>
              </span>
            </>
          )}
        </div>
      </section>

      {/* Concise Astrological Explanation + Draw Day Outfit & Behavior Guide */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: isRolling ? 0.45 : 1 }}
        transition={{ duration: 0.35 }}
        className="grid grid-cols-1 gap-6 lg:grid-cols-12"
      >
        {/* Concise Astrology Reasoning */}
        <section className="relative border border-[#E5C170]/30 bg-[#161030]/92 p-6 sm:p-8 lg:col-span-6">
          <div className="gold-shimmer-line pointer-events-none absolute inset-x-0 top-0 h-px opacity-75" aria-hidden="true" />
          <div className="flex items-center gap-2 text-[#E8C472]">
            <Sparkles className="h-4 w-4" />
            <h3 className="font-display text-lg font-semibold text-[#FAF6ED]">
              ทำไมเลขชุดนี้จึงเหมาะกับคุณ
            </h3>
          </div>

          <p className="mt-3 text-sm leading-7 text-[#D5CFE8]">{result.explanation}</p>

          <dl className="mt-5 grid grid-cols-1 gap-3.5 border-t border-[#E5C170]/18 pt-5 sm:grid-cols-2">
            {result.keyReasons.map((item) => (
              <div key={item.label}>
                <dt className="text-xs text-[#9E96BC]">{item.label}</dt>
                <dd className="mt-0.5 text-sm font-medium text-[#FCEAB7]">{item.value}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-5 border-t border-[#E5C170]/18 pt-4 text-xs text-[#ABA3C7]">
            {result.engineNotes.twoDigit}
          </p>
        </section>

        {/* Draw-Day Dress & Action Guide */}
        <section className="relative border border-[#E5C170]/30 bg-[#161030]/92 p-6 sm:p-8 lg:col-span-6">
          <div className="gold-shimmer-line pointer-events-none absolute inset-x-0 top-0 h-px opacity-75" aria-hidden="true" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#E8C472]">
              <Shirt className="h-4 w-4" />
              <h3 className="font-display text-lg font-semibold text-[#FAF6ED]">
                การแต่งกายและเสริมดวงประจำงวด
              </h3>
            </div>
            <span className="whitespace-nowrap shrink-0 text-xs text-[#ABA3C7]">
              วัน{result.guide.drawWeekdayName} · {result.guide.lunarPhaseLabel}
            </span>
          </div>

          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
              <dt className="text-[#ABA3C7] shrink-0">สีเสื้อมงคลประจำงวด</dt>
              <dd className="font-medium text-[#FCEAB7] sm:text-right">
                {result.guide.luckyColors.join(' · ')}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
              <dt className="text-[#ABA3C7] shrink-0">สีที่ควรเลี่ยง</dt>
              <dd className="font-medium text-rose-300 sm:text-right">{result.guide.avoidColor}</dd>
            </div>
            <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
              <dt className="text-[#ABA3C7] shrink-0">ช่วงเวลาซื้อที่เหมาะ</dt>
              <dd className="font-medium text-[#FAF6ED] sm:text-right">{result.guide.bestTime}</dd>
            </div>
            <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
              <dt className="inline-flex items-center gap-1 text-[#ABA3C7] shrink-0">
                <Compass className="h-3.5 w-3.5 text-[#E8C472]" />
                <span>ทิศเปิดรับโชค</span>
              </dt>
              <dd className="font-medium text-[#FAF6ED] sm:text-right">{result.guide.luckyDirection}</dd>
            </div>
          </dl>

          <p className="mt-4 border-t border-[#E5C170]/18 pt-4 text-xs leading-relaxed text-[#C7C0DE]">
            <span className="font-semibold text-[#FCEAB7]">สไตล์การแต่งตัว: </span>
            {result.guide.outfitTip}
          </p>

          <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-[#D5CFE8]">
            {result.guide.actions.map((act, idx) => (
              <li key={idx}>
                {idx + 1}. {act}
              </li>
            ))}
          </ul>
        </section>
      </motion.div>
    </motion.div>
  );
}
