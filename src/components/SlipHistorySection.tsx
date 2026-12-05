import { FormEvent, useState } from 'react';
import { Award, CheckCircle2, Eye, Share2, Trash2 } from 'lucide-react';
import { downloadWinCardPng } from '../utils/exportSlipImage';
import {
  checkSlipAgainstOfficialDraw,
  OfficialDrawNumbers,
  SavedSlipRecord,
  SlipCheckOutcome,
} from '../utils/slipHistory';
import { playWinFanfare } from '../utils/whisperAudio';

interface SlipHistorySectionProps {
  slips: SavedSlipRecord[];
  soundMuted: boolean;
  onSelectSlip: (record: SavedSlipRecord) => void;
  onDeleteSlip: (id: string) => void;
  onSaveCheckOutcome: (id: string, outcome: SlipCheckOutcome) => void;
}

export default function SlipHistorySection({
  slips,
  soundMuted,
  onSelectSlip,
  onDeleteSlip,
  onSaveCheckOutcome,
}: SlipHistorySectionProps) {
  const [checkingSlipId, setCheckingSlipId] = useState<string | null>(null);
  const [officialForm, setOfficialForm] = useState<OfficialDrawNumbers>({
    firstPrize: '',
    frontThree1: '',
    frontThree2: '',
    backThree1: '',
    backThree2: '',
    backTwo: '',
  });
  const [formError, setFormError] = useState('');
  const [exportingWinId, setExportingWinId] = useState<string | null>(null);

  const openChecker = (record: SavedSlipRecord) => {
    if (checkingSlipId === record.id) {
      setCheckingSlipId(null);
      return;
    }
    setCheckingSlipId(record.id);
    setFormError('');
    if (record.checkOutcome) {
      setOfficialForm(record.checkOutcome.official);
    } else {
      setOfficialForm({
        firstPrize: '',
        frontThree1: '',
        frontThree2: '',
        backThree1: '',
        backThree2: '',
        backTwo: '',
      });
    }
  };

  const handleCheckSubmit = (e: FormEvent, record: SavedSlipRecord) => {
    e.preventDefault();
    const fp = officialForm.firstPrize.replace(/\D/g, '');
    const b2 = officialForm.backTwo.replace(/\D/g, '');
    if (fp.length !== 6 && b2.length !== 2) {
      setFormError('กรุณากรอกอย่างน้อยรางวัลที่ 1 (6 หลัก) หรือเลขท้าย 2 ตัว (2 หลัก)');
      return;
    }
    setFormError('');
    const outcome = checkSlipAgainstOfficialDraw(record.result, officialForm);
    onSaveCheckOutcome(record.id, outcome);
    if (outcome.isHit) {
      playWinFanfare(soundMuted);
    }
  };

  const handleShareWinCard = async (record: SavedSlipRecord) => {
    if (!record.checkOutcome) return;
    setExportingWinId(record.id);
    try {
      await downloadWinCardPng(record.result, record.checkOutcome);
    } finally {
      setExportingWinId(null);
    }
  };

  return (
    <section
      id="slip-history"
      className="relative border border-[#E5C170]/30 bg-[#161030]/92 p-6 shadow-[0_14px_38px_rgba(4,2,14,0.48)] backdrop-blur-sm sm:p-8 scroll-mt-24"
    >
      <div className="gold-shimmer-line pointer-events-none absolute inset-x-0 top-0 h-px opacity-75" aria-hidden="true" />
      <div className="flex flex-col gap-1 border-b border-[#E5C170]/20 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs text-[#F1CE7C]">บันทึกอัตโนมัติในเครื่องของคุณ</p>
          <h2 className="mt-0.5 font-display text-xl font-semibold text-[#FAF6ED] sm:text-2xl">
            ประวัติโพย และตรวจผลหลังหวยออก
          </h2>
        </div>
        <span className="font-mono text-xs text-[#ABA3C7] tabular-nums">
          บันทึกไว้ {slips.length} โพย
        </span>
      </div>

      {slips.length === 0 ? (
        <p className="mt-5 text-sm text-[#ABA3C7]">
          ยังไม่มีประวัติโพย เมื่อคุณเปิดโพยพรายกระซิบ ระบบจะบันทึกไว้ที่นี่เพื่อให้กลับมาตรวจผลรางวัลหลังงวดออกได้ทันที
        </p>
      ) : (
        <div className="mt-4 divide-y divide-[#E5C170]/16">
          {slips.map((record) => {
            const isOpen = checkingSlipId === record.id;
            const outcome = record.checkOutcome;

            return (
              <div key={record.id} className="py-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#ABA3C7]">
                      <span className="font-medium text-[#FAF6ED]">
                        {record.result.mode === 'personal'
                          ? `ดวงคุณ${record.result.displayName}`
                          : 'เสี่ยงทายอิสระ'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>งวด {record.result.drawDateLabel}</span>
                      {outcome && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              outcome.isHit
                                ? 'font-semibold text-emerald-300'
                                : outcome.isNearMiss
                                  ? 'font-medium text-[#F5DC9B]'
                                  : 'text-[#9E96BC]'
                            }
                          >
                            {outcome.isHit
                              ? 'พรายกระซิบเข้าเป้า!'
                              : outcome.isNearMiss
                                ? 'เลขเด่นเข้ากระแส'
                                : 'ตรวจผลแล้ว'}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-baseline gap-x-4 gap-y-1 font-mono text-sm tabular-nums text-[#FCEAB7]">
                      <span>
                        <span className="font-sans text-xs text-[#9E96BC]">6 ตัว: </span>
                        <strong>{record.result.firstPrize6}</strong>
                      </span>
                      <span>
                        <span className="font-sans text-xs text-[#9E96BC]">ท้าย 2 ตัว: </span>
                        <strong>{record.result.backTwo.join(' / ')}</strong>
                      </span>
                      <span className="hidden sm:inline text-[#D5CFE8]">
                        <span className="font-sans text-xs text-[#9E96BC]">ท้าย 3 ตัว: </span>
                        {record.result.backThree.join(' / ')}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSelectSlip(record)}
                      className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 border border-[#E5C170]/30 bg-[#110C26] px-3 py-1.5 text-xs font-medium text-[#FAF6ED] transition-colors hover:border-[#F5DC9B] hover:text-[#FCEAB7]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>ดูโพย</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openChecker(record)}
                      className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 border px-3 py-1.5 text-xs font-medium transition-colors ${
                        isOpen
                          ? 'gold-shimmer-btn border-transparent font-semibold text-[#120B26]'
                          : 'border-[#E5C170]/55 bg-[#201744] text-[#FCEAB7] hover:border-[#FCEAB7]'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{isOpen ? 'ปิดช่องตรวจ' : 'ตรวจผลงวดนี้'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSlip(record.id)}
                      aria-label="ลบโพยนี้"
                      className="p-1.5 text-[#857CA6] transition-colors hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Inline Post-Draw Prize Checker */}
                {isOpen && (
                  <div className="mt-4 border border-[#E5C170]/28 bg-[#100B24] p-4 sm:p-5">
                    <form onSubmit={(e) => handleCheckSubmit(e, record)} className="space-y-4">
                      <p className="text-xs font-medium text-[#F5DC9B]">
                        กรอกผลสลากงวดวันที่ {record.result.drawDateLabel} เพื่อเทียบกับโพยนี้
                      </p>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                        <div className="col-span-2 sm:col-span-1 lg:col-span-2">
                          <label className="block text-[11px] text-[#ABA3C7]">รางวัลที่ 1 (6 หลัก)</label>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={officialForm.firstPrize}
                            onChange={(e) =>
                              setOfficialForm({
                                ...officialForm,
                                firstPrize: e.target.value.replace(/\D/g, '').slice(0, 6),
                              })
                            }
                            placeholder="เช่น 123456"
                            className="mt-1 w-full border border-[#DFB45F]/30 bg-[#171133] px-3 py-2 font-mono text-sm text-[#FAF6ED] placeholder:text-[#766E96] tabular-nums focus:border-[#F5DC9B] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#ABA3C7]">เลขท้าย 2 ตัว</label>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={2}
                            value={officialForm.backTwo}
                            onChange={(e) =>
                              setOfficialForm({
                                ...officialForm,
                                backTwo: e.target.value.replace(/\D/g, '').slice(0, 2),
                              })
                            }
                            placeholder="เช่น 59"
                            className="mt-1 w-full border border-[#DFB45F]/30 bg-[#171133] px-3 py-2 font-mono text-sm text-[#FAF6ED] placeholder:text-[#766E96] tabular-nums focus:border-[#F5DC9B] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#ABA3C7]">หน้า 3 ตัว (1)</label>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={3}
                            value={officialForm.frontThree1}
                            onChange={(e) =>
                              setOfficialForm({
                                ...officialForm,
                                frontThree1: e.target.value.replace(/\D/g, '').slice(0, 3),
                              })
                            }
                            placeholder="ไม่บังคับ"
                            className="mt-1 w-full border border-[#DFB45F]/30 bg-[#171133] px-3 py-2 font-mono text-sm text-[#FAF6ED] placeholder:text-[#766E96] tabular-nums focus:border-[#F5DC9B] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#ABA3C7]">ท้าย 3 ตัว (1)</label>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={3}
                            value={officialForm.backThree1}
                            onChange={(e) =>
                              setOfficialForm({
                                ...officialForm,
                                backThree1: e.target.value.replace(/\D/g, '').slice(0, 3),
                              })
                            }
                            placeholder="ไม่บังคับ"
                            className="mt-1 w-full border border-[#DFB45F]/30 bg-[#171133] px-3 py-2 font-mono text-sm text-[#FAF6ED] placeholder:text-[#766E96] tabular-nums focus:border-[#F5DC9B] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#ABA3C7]">ท้าย 3 ตัว (2)</label>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={3}
                            value={officialForm.backThree2}
                            onChange={(e) =>
                              setOfficialForm({
                                ...officialForm,
                                backThree2: e.target.value.replace(/\D/g, '').slice(0, 3),
                              })
                            }
                            placeholder="ไม่บังคับ"
                            className="mt-1 w-full border border-[#DFB45F]/30 bg-[#171133] px-3 py-2 font-mono text-sm text-[#FAF6ED] placeholder:text-[#766E96] tabular-nums focus:border-[#F5DC9B] focus:outline-none"
                          />
                        </div>
                      </div>

                      {formError && <p className="text-xs text-rose-300">{formError}</p>}

                      <div className="flex items-center gap-3">
                        <button
                          type="submit"
                          className="gold-shimmer-btn whitespace-nowrap px-4 py-2 text-xs font-semibold text-[#120B26]"
                        >
                          เทียบผลรางวัลเดี๋ยวนี้
                        </button>
                      </div>
                    </form>

                    {/* Outcome Banner */}
                    {outcome && (
                      <div
                        className={`mt-4 border p-4 ${
                          outcome.isHit
                            ? 'border-[#E8C472] bg-gradient-to-r from-[#261B52] via-[#1D1440] to-[#171033] text-[#FAF6ED]'
                            : 'border-[#E5C170]/25 bg-[#161030] text-[#FAF6ED]'
                        }`}
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex items-center gap-2.5">
                            {outcome.isHit && <Award className="h-5 w-5 shrink-0 text-[#FCEAB7]" />}
                            <div>
                              <h4
                                className={`font-display text-lg font-semibold ${
                                  outcome.isHit ? 'text-[#FCEAB7]' : 'text-[#FAF6ED]'
                                }`}
                              >
                                {outcome.headline}
                              </h4>
                              {outcome.matchedItems.length > 0 && (
                                <ul className="mt-1.5 space-y-1 text-xs">
                                  {outcome.matchedItems.map((m, idx) => (
                                    <li key={idx}>
                                      <span className="text-[#F1CE7C]">{m.prizeName}:</span>{' '}
                                      <strong className="font-mono text-white tabular-nums">{m.number}</strong>{' '}
                                      <span className="text-[#C7C0DE]">— {m.note}</span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          </div>

                          {outcome.isHit && (
                            <button
                              type="button"
                              onClick={() => handleShareWinCard(record)}
                              disabled={exportingWinId === record.id}
                              className="gold-shimmer-btn inline-flex items-center gap-1.5 self-start whitespace-nowrap shrink-0 px-4 py-2 text-xs font-semibold text-[#120B26] sm:self-center"
                            >
                              <Share2 className="h-3.5 w-3.5" />
                              <span>
                                {exportingWinId === record.id ? 'กำลังสร้างรูป...' : 'บันทึกรูปอวดผล 9:16'}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
