import { FormEvent, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Award,
  Check,
  ExternalLink,
  Heart,
  Link2,
  LogIn,
  LogOut,
  MessageCircle,
  Send,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import {
  addReviewComment,
  checkUserLikedReview,
  createCommunityReview,
  loadReviewComments,
  removeReview,
  removeReviewComment,
  ReviewCommentItem,
  ReviewItem,
  subscribeToReviews,
  toggleReviewLike,
} from '../lib/communityService';
import {
  getShareableExternalUrl,
  InAppBrowserInfo,
  openInExternalBrowser,
} from '../utils/inAppBrowser';
import { CornerFiligree } from './PhraiMotifs';

interface CommunityReviewsSectionProps {
  user: User | null;
  authReady: boolean;
  anonymousAuthDisabled: boolean;
  inAppInfo: InAppBrowserInfo;
  defaultDrawLabel: string;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

const PRIZE_PRESETS = ['เลขมงคล 2 ตัว', 'เลขมงคล 3 ตัวท้าย', 'เลขมงคล 3 ตัวหน้า', 'เลขมงคล'];
const ADMIN_EMAIL = 'ryojung2558@gmail.com';
const NICKNAME_STORAGE_KEY = 'phrai_krasip_nickname_v1';
const POST_COOLDOWN_MS = 20000;

function formatRelativeTime(ts: { toDate: () => Date } | null): string {
  if (!ts) return 'เมื่อสักครู่';
  const date = ts.toDate();
  const diffMin = Math.floor((Date.now() - date.getTime()) / 60000);
  if (diffMin < 1) return 'เมื่อสักครู่';
  if (diffMin < 60) return `${diffMin} นาทีที่แล้ว`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} ชม. ที่แล้ว`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay} วันที่แล้ว`;
  return date.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' });
}

function loadSavedNickname(): string {
  try {
    return localStorage.getItem(NICKNAME_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

function saveNickname(name: string): void {
  try {
    if (name.trim()) {
      localStorage.setItem(NICKNAME_STORAGE_KEY, name.trim().slice(0, 50));
    }
  } catch {
    // Ignore private-mode storage limits
  }
}

export default function CommunityReviewsSection({
  user,
  authReady,
  anonymousAuthDisabled,
  inAppInfo,
  defaultDrawLabel,
  onSignIn,
  onSignOut,
}: CommunityReviewsSectionProps) {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [filterMode, setFilterMode] = useState<'all' | 'wins'>('all');

  // Review composer state
  const [authorName, setAuthorName] = useState<string>(() => loadSavedNickname());
  const [rating, setRating] = useState<number>(5);
  const [didWin, setDidWin] = useState<boolean>(false);
  const [prizeLabel, setPrizeLabel] = useState<string>('เลขมงคล 2 ตัว');
  const [luckyNumberHit, setLuckyNumberHit] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [formNotice, setFormNotice] = useState<string>('');
  const [lastPostedAt, setLastPostedAt] = useState<number>(0);

  // Likes & Comments local caches
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [likingId, setLikingId] = useState<string | null>(null);
  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [commentsByReview, setCommentsByReview] = useState<Record<string, ReviewCommentItem[]>>({});
  const [loadingCommentsId, setLoadingCommentsId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState<string>('');
  const [sendingComment, setSendingComment] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);

  const isGuestSession = Boolean(user?.isAnonymous);
  const isGoogleMember = Boolean(user && !user.isAnonymous);
  const isAdmin = Boolean(user && !user.isAnonymous && user.emailVerified && user.email === ADMIN_EMAIL);

  // Sync default display name from Google account when signed in with Google
  useEffect(() => {
    if (isGoogleMember && user?.displayName && !authorName) {
      setAuthorName(user.displayName.slice(0, 50));
    }
  }, [isGoogleMember, user, authorName]);

  useEffect(() => {
    const unsub = subscribeToReviews((list) => {
      setReviews(list);
      setLoadingReviews(false);
    });
    return unsub;
  }, []);

  const activeUid = user?.uid ?? null;

  useEffect(() => {
    if (!user || !activeUid || reviews.length === 0) {
      setLikedIds({});
      return;
    }
    let cancelled = false;

    const loadLikes = async () => {
      try {
        await user.getIdToken();
      } catch {
        return;
      }
      if (cancelled) return;

      const entries = await Promise.all(
        reviews.slice(0, 15).map(async (r) => {
          try {
            const liked = await checkUserLikedReview(r.id, activeUid);
            return [r.id, liked] as const;
          } catch {
            return [r.id, false] as const;
          }
        })
      );
      if (cancelled) return;
      const next: Record<string, boolean> = {};
      entries.forEach(([id, liked]) => {
        next[id] = liked;
      });
      setLikedIds(next);
    };

    loadLikes();

    return () => {
      cancelled = true;
    };
  }, [activeUid, reviews.length]);

  const handleCopyLineLink = () => {
    const url = getShareableExternalUrl();
    if (navigator.clipboard?.writeText && url) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    setCopiedShareLink(true);
    window.setTimeout(() => setCopiedShareLink(false), 2000);
  };

  const handleSignInClick = async () => {
    if (inAppInfo.isInApp) {
      const opened = openInExternalBrowser(inAppInfo);
      if (!opened) {
        setFormNotice(
          `เบราว์เซอร์ในแอป ${inAppInfo.appName} ไม่รองรับหน้าต่างล็อกอิน Google กรุณากดจุด ⋮ หรือปุ่มแชร์แล้วเลือก "เปิดใน Chrome / Safari" (หรือเขียนรีวิวแบบตั้งชื่อเล่นได้เลยทันทีโดยไม่ต้องล็อกอินครับ)`
        );
      }
      return;
    }

    setAuthLoading(true);
    setFormNotice('');
    try {
      await onSignIn();
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'โดเมนนี้';
        setFormNotice(
          `โดเมน ${host} ยังไม่ได้เพิ่มใน Firebase Authentication → Settings → Authorized domains`
        );
      } else if (code === 'auth/popup-closed-by-user') {
        setFormNotice('ยกเลิกการเข้าสู่ระบบแล้ว');
      } else {
        setFormNotice('ไม่สามารถเข้าสู่ระบบ Google ได้ในขณะนี้ คุณสามารถตั้งชื่อเล่นแล้วรีวิวได้เลยทันทีครับ');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      setFormNotice(
        anonymousAuthDisabled
          ? 'ระบบรีวิวแบบไม่ต้องล็อกอินยังไม่ได้เปิดใช้งาน (แอดมินสามารถเปิดสวิตช์ Anonymous ใน Firebase Console → Authentication → Sign-in method หรือกดเข้าสู่ระบบ Google ด้านบน)'
          : 'กำลังเตรียมระบบสมาชิก กรุณารอสักครู่แล้วกดส่งอีกครั้ง'
      );
      return;
    }
    const cleanName = authorName.trim();
    if (isGuestSession && cleanName.length < 1) {
      setFormNotice('กรุณาตั้งชื่อเล่นก่อนส่งรีวิว (เช่น พี่บอย, แม่หมอปุ๊ก, สายมูนำโชค)');
      return;
    }
    if (message.trim().length < 2) {
      setFormNotice('กรุณาพิมพ์ข้อความรีวิวอย่างน้อย 2 ตัวอักษร');
      return;
    }
    const now = Date.now();
    if (!isAdmin && now - lastPostedAt < POST_COOLDOWN_MS) {
      const waitSec = Math.ceil((POST_COOLDOWN_MS - (now - lastPostedAt)) / 1000);
      setFormNotice(`กรุณารออีก ${waitSec} วินาทีก่อนส่งรีวิวถัดไปครับ`);
      return;
    }

    setSubmitting(true);
    setFormNotice('');
    const finalName = cleanName || user.displayName || 'สมาชิกพรายกระซิบ';
    saveNickname(finalName);

    try {
      await createCommunityReview(user, {
        authorName: finalName,
        rating,
        didWin,
        prizeLabel: didWin ? prizeLabel : '',
        drawDateLabel: defaultDrawLabel,
        luckyNumberHit: didWin ? luckyNumberHit : '',
        message: message.trim(),
      });
      setLastPostedAt(Date.now());
      setMessage('');
      setLuckyNumberHit('');
      setDidWin(false);
      setRating(5);
      setFormNotice('ส่งรีวิวของคุณเรียบร้อยแล้ว ขอบคุณที่ร่วมแบ่งปันโชคลาภครับ');
    } catch {
      setFormNotice('บันทึกไม่สำเร็จ กรุณาตรวจสอบข้อความและลองใหม่อีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleLike = async (reviewId: string) => {
    if (!user) {
      setFormNotice('กรุณาเข้าสู่ระบบเพื่อกดถูกใจและร่วมยินดี');
      return;
    }
    if (likingId === reviewId) return;
    setLikingId(reviewId);
    try {
      const nowLiked = await toggleReviewLike(reviewId, user);
      setLikedIds((prev) => ({ ...prev, [reviewId]: nowLiked }));
    } catch {
      // Handled by handleFirestoreError
    } finally {
      setLikingId(null);
    }
  };

  const handleToggleComments = async (reviewId: string) => {
    if (openCommentsId === reviewId) {
      setOpenCommentsId(null);
      return;
    }
    setOpenCommentsId(reviewId);
    setCommentDraft('');
    setLoadingCommentsId(reviewId);
    try {
      const items = await loadReviewComments(reviewId);
      setCommentsByReview((prev) => ({ ...prev, [reviewId]: items }));
    } catch {
      // Logged via handleFirestoreError
    } finally {
      setLoadingCommentsId(null);
    }
  };

  const handleAddComment = async (e: FormEvent, reviewId: string) => {
    e.preventDefault();
    if (!user || !commentDraft.trim() || sendingComment) return;
    const commentAuthor = authorName.trim() || user.displayName || 'สมาชิกพรายกระซิบ';
    saveNickname(commentAuthor);
    setSendingComment(true);
    try {
      await addReviewComment(reviewId, user, commentDraft.trim(), commentAuthor);
      setCommentDraft('');
      const refreshed = await loadReviewComments(reviewId);
      setCommentsByReview((prev) => ({ ...prev, [reviewId]: refreshed }));
    } catch {
      // Logged via handleFirestoreError
    } finally {
      setSendingComment(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    try {
      await removeReview(reviewId);
    } catch {
      // Logged via handleFirestoreError
    }
  };

  const handleDeleteComment = async (reviewId: string, commentId: string) => {
    try {
      await removeReviewComment(reviewId, commentId, isAdmin);
      const refreshed = await loadReviewComments(reviewId);
      setCommentsByReview((prev) => ({ ...prev, [reviewId]: refreshed }));
    } catch {
      // Logged via handleFirestoreError
    }
  };

  const visibleReviews =
    filterMode === 'wins' ? reviews.filter((r) => r.didWin) : reviews;

  return (
    <section
      id="community-reviews"
      className="relative border border-[#E5C170]/35 bg-[#161030]/92 p-6 shadow-[0_14px_40px_rgba(4,2,14,0.52)] backdrop-blur-sm sm:p-8 scroll-mt-24"
    >
      <div className="gold-shimmer-line pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-85" aria-hidden="true" />
      <CornerFiligree position="tl" />
      <CornerFiligree position="tr" />

      {/* Section Header & Filter Tabs */}
      <div className="flex flex-col gap-4 border-b border-[#E5C170]/20 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#F1CE7C]">ชุมชนคนรักโชคลาภ · แชร์ผลและร่วมยินดี</p>
          <h2 className="mt-1 font-display text-xl font-semibold text-[#FAF6ED] sm:text-2xl">
            เสียงรีวิวจากสมาชิกพรายกระซิบ
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleCopyLineLink}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border border-[#E5C170]/35 bg-[#100B24] px-3 py-1.5 text-xs text-[#F5DC9B] transition-colors hover:border-[#FCEAB7]"
            title="คัดลอกลิงก์ชวนเพื่อนที่เปิดผ่าน LINE แล้วเด้งเข้าเบราว์เซอร์จริงอัตโนมัติ"
          >
            {copiedShareLink ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-300" />
                <span>คัดลอกลิงก์แชร์แล้ว</span>
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5" />
                <span>คัดลอกลิงก์แชร์เข้า LINE</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-1 border border-[#E5C170]/25 bg-[#100B24] p-1">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`whitespace-nowrap shrink-0 px-3 py-1.5 text-xs font-medium transition-colors ${
                filterMode === 'all'
                  ? 'gold-shimmer-btn font-semibold text-[#120B26]'
                  : 'text-[#ABA3C7] hover:text-[#FCEAB7]'
              }`}
            >
              ทั้งหมด ({reviews.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('wins')}
              className={`whitespace-nowrap shrink-0 px-3 py-1.5 text-xs font-medium transition-colors ${
                filterMode === 'wins'
                  ? 'gold-shimmer-btn font-semibold text-[#120B26]'
                  : 'text-[#ABA3C7] hover:text-[#FCEAB7]'
              }`}
            >
              เข้าเป้า / ถูกรางวัล ({reviews.filter((r) => r.didWin).length})
            </button>
          </div>
        </div>
      </div>

      {/* Instant Review Composer (Anonymous with Nickname OR Verified Google Member) */}
      <div className="mt-6 border border-[#E5C170]/25 bg-[#100B24]/95 p-5">
        {!authReady ? (
          <p className="text-xs text-[#9E96BC]">กำลังเชื่อมต่อระบบชุมชน...</p>
        ) : !user ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-[#FAF6ED]">
                ชอบแนวทางหรือมีประสบการณ์ดี ๆ จากพรายกระซิบ? มารีวิวและพูดคุยกับเพื่อนสมาชิกกันได้ครับ
              </p>
              <p className="mt-0.5 text-xs text-[#ABA3C7]">
                {anonymousAuthDisabled
                  ? 'แอดมินสามารถเปิดสวิตช์ Anonymous ใน Firebase Console → Authentication → Sign-in method เพื่อให้เพื่อนรีวิวแบบตั้งชื่อเล่นได้ทันทีโดยไม่ต้องล็อกอิน'
                  : 'เข้าสู่ระบบด้วย Google เพื่อเขียนรีวิว กดถูกใจ และร่วมยินดีกับเพื่อนสมาชิก'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSignInClick}
              disabled={authLoading}
              className="gold-shimmer-btn inline-flex items-center justify-center gap-2 self-start whitespace-nowrap shrink-0 px-4 py-2.5 text-xs font-semibold text-[#120B26] disabled:opacity-50 sm:self-center"
            >
              {inAppInfo.isInApp ? (
                <>
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>เปิดใน Chrome / Safari เพื่อล็อกอิน</span>
                </>
              ) : (
                <>
                  <LogIn className="h-3.5 w-3.5" />
                  <span>{authLoading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบด้วย Google'}</span>
                </>
              )}
            </button>
          </div>
        ) : (
          <form onSubmit={handleReviewSubmit} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5C170]/14 pb-3">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                {isGoogleMember ? (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5 text-[#67E8F9]" />
                    <span className="text-[#D5CFE8]">
                      บัญชี Google:{' '}
                      <strong className="text-[#FCEAB7]">{user.displayName || 'สมาชิก'}</strong>
                    </span>
                    {isAdmin && (
                      <span className="text-[#67E8F9]">· ผู้ดูแลระบบ (ลบรีวิว/คอมเมนต์ได้)</span>
                    )}
                  </>
                ) : (
                  <span className="text-[#D5CFE8]">
                    เขียนรีวิวแบบไม่ต้องล็อกอิน · ตั้งชื่อเล่นเองได้ทันที
                  </span>
                )}
              </div>

              {isGoogleMember ? (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1 text-xs text-[#9E96BC] transition-colors hover:text-[#FCEAB7]"
                >
                  <LogOut className="h-3 w-3" />
                  <span>ออกจากบัญชี Google</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSignInClick}
                  disabled={authLoading}
                  className="inline-flex items-center gap-1.5 text-xs text-[#F1CE7C] transition-colors hover:text-[#FFF0C4]"
                >
                  {inAppInfo.isInApp ? (
                    <>
                      <ExternalLink className="h-3 w-3" />
                      <span>เปิดใน Chrome / Safari (สำหรับแอดมิน)</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="h-3 w-3" />
                      <span>{authLoading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ Google (ไม่บังคับ)'}</span>
                    </>
                  )}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="review-author" className="block text-xs text-[#ABA3C7]">
                  ตั้งชื่อเล่นที่จะแสดงในรีวิว {isGuestSession && <span className="text-[#F1CE7C]">*</span>}
                </label>
                <input
                  id="review-author"
                  type="text"
                  maxLength={50}
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="เช่น พี่บอย, แม่หมอปุ๊ก, สายมูนำโชค"
                  className="mt-1 w-full border border-[#DFB45F]/30 bg-[#171133] px-3 py-2 text-sm text-[#FAF6ED] placeholder:text-[#787099] focus:border-[#F5DC9B] focus:outline-none"
                />
              </div>

              <div>
                <span className="block text-xs text-[#ABA3C7]">ให้คะแนนความประทับใจ</span>
                <div className="mt-1.5 flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`ให้ ${star} ดาว`}
                      className="p-0.5 transition-transform hover:scale-110"
                    >
                      <Star
                        className={`h-5 w-5 ${
                          star <= rating
                            ? 'fill-[#F1CE7C] text-[#F1CE7C]'
                            : 'text-[#483D73]'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-1 font-mono text-xs text-[#C7C0DE] tabular-nums">
                    {rating}/5
                  </span>
                </div>
              </div>
            </div>

            {/* Win report toggle */}
            <div className="space-y-3 border-t border-[#E5C170]/18 pt-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#FAF6ED]">
                <input
                  type="checkbox"
                  checked={didWin}
                  onChange={(e) => setDidWin(e.target.checked)}
                  className="h-4 w-4 accent-[#E8C472]"
                />
                <span>โพยพรายกระซิบพาเข้าเป้า / ถูกรางวัลในงวดนี้!</span>
              </label>

              {didWin && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="review-prize" className="block text-[11px] text-[#ABA3C7]">
                      รางวัลที่เข้าเป้า
                    </label>
                    <select
                      id="review-prize"
                      value={prizeLabel}
                      onChange={(e) => setPrizeLabel(e.target.value)}
                      className="mt-1 w-full border border-[#DFB45F]/30 bg-[#171133] px-3 py-2 text-xs text-[#FAF6ED] focus:border-[#F5DC9B] focus:outline-none"
                    >
                      {PRIZE_PRESETS.map((p) => (
                        <option key={p} value={p} className="bg-[#161030] text-[#FAF6ED]">
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="review-hit-num" className="block text-[11px] text-[#ABA3C7]">
                      เลขที่ถูก (ไม่บังคับ)
                    </label>
                    <input
                      id="review-hit-num"
                      type="text"
                      maxLength={12}
                      value={luckyNumberHit}
                      onChange={(e) =>
                        setLuckyNumberHit(e.target.value.replace(/[^\d\s\-/]/g, '').slice(0, 12))
                      }
                      placeholder="เช่น 59 หรือ 459"
                      className="mt-1 w-full border border-[#DFB45F]/30 bg-[#171133] px-3 py-2 font-mono text-xs text-[#FAF6ED] placeholder:text-[#787099] tabular-nums focus:border-[#F5DC9B] focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-[#ABA3C7]">
                <label htmlFor="review-message">ข้อความรีวิวหรือแบ่งปันโชค</label>
                <span className="font-mono text-[11px] text-[#857CA6] tabular-nums">
                  {message.length}/500
                </span>
              </div>
              <textarea
                id="review-message"
                rows={3}
                maxLength={500}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="เล่าประสบการณ์ เช่น สีเสื้อตรงใจ โพยเข้าเป้า 2 ตัว หรือขอพรร่วมกัน..."
                className="mt-1 w-full border border-[#DFB45F]/30 bg-[#171133] px-3.5 py-2.5 text-sm text-[#FAF6ED] placeholder:text-[#787099] focus:border-[#F5DC9B] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="gold-shimmer-btn inline-flex items-center gap-2 whitespace-nowrap px-5 py-2.5 text-xs font-semibold text-[#120B26] disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{submitting ? 'กำลังส่งรีวิว...' : 'โพสต์รีวิว'}</span>
              </button>
              {formNotice && <p className="text-xs text-[#F5DC9B]">{formNotice}</p>}
            </div>
          </form>
        )}

        {!user && formNotice && (
          <p className="mt-3 text-xs text-[#F5DC9B]">{formNotice}</p>
        )}
      </div>

      {/* Live Reviews List */}
      <div className="mt-6">
        {loadingReviews ? (
          <p className="py-8 text-center text-sm text-[#ABA3C7]">กำลังโหลดรีวิวจากผู้ใช้งาน...</p>
        ) : visibleReviews.length === 0 ? (
          <div className="border border-dashed border-[#E5C170]/28 px-5 py-10 text-center">
            <p className="font-display text-base font-medium text-[#FAF6ED]">
              {filterMode === 'wins'
                ? 'ยังไม่มีรีวิวเข้าเป้าในหมวดนี้'
                : 'เป็นคนแรกที่มารีวิวและเปิดประเดิมโชคลาภให้ชุมชนพรายกระซิบ'}
            </p>
            <p className="mt-1 text-xs text-[#9E96BC]">
              แวะมาบอกเล่าประสบการณ์หรือร่วมยินดีกับเพื่อนสมาชิกได้เสมอนะครับ
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E5C170]/16">
            {visibleReviews.map((rev) => {
              const isLiked = Boolean(likedIds[rev.id]);
              const isCommentsOpen = openCommentsId === rev.id;
              const comments = commentsByReview[rev.id] ?? [];
              const canDelete = Boolean(user && (user.uid === rev.authorId || isAdmin));

              return (
                <article key={rev.id} className="py-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        <strong className="text-sm font-semibold text-[#FAF6ED]">
                          {rev.authorName}
                        </strong>
                        <span aria-hidden="true" className="text-[#4F447A]">·</span>
                        <span className="inline-flex items-center gap-0.5 text-[#F1CE7C]" aria-label={`${rev.rating} ดาว`}>
                          {Array.from({ length: rev.rating }).map((_, idx) => (
                            <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                          ))}
                        </span>
                        <span aria-hidden="true" className="text-[#4F447A]">·</span>
                        <span className="text-[#9E96BC]">{formatRelativeTime(rev.createdAt)}</span>
                      </div>

                      {rev.didWin && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-emerald-300">
                          <Award className="h-3.5 w-3.5 text-[#FCEAB7]" />
                          <span>
                            เข้าเป้า {rev.prizeLabel || 'รางวัล'}
                            {rev.luckyNumberHit ? ` เลข ${rev.luckyNumberHit}` : ''}
                          </span>
                          <span aria-hidden="true" className="text-[#4F447A]">·</span>
                          <span className="font-normal text-[#ABA3C7]">งวด {rev.drawDateLabel}</span>
                        </div>
                      )}
                    </div>

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDeleteReview(rev.id)}
                        aria-label="ลบรีวิว"
                        title={isAdmin ? 'ลบรีวิว (ผู้ดูแลระบบ)' : 'ลบรีวิวของคุณ'}
                        className="p-1 text-[#857CA6] transition-colors hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-[#D5CFE8]">
                    {rev.message}
                  </p>

                  {/* Interactive Actions: Like & Comment */}
                  <div className="mt-3.5 flex items-center gap-5 text-xs">
                    <button
                      type="button"
                      onClick={() => handleToggleLike(rev.id)}
                      disabled={likingId === rev.id}
                      className={`inline-flex items-center gap-1.5 font-medium transition-colors ${
                        isLiked
                          ? 'text-rose-300'
                          : 'text-[#ABA3C7] hover:text-[#FCEAB7]'
                      }`}
                    >
                      <Heart className={`h-3.5 w-3.5 ${isLiked ? 'fill-current' : ''}`} />
                      <span className="font-mono tabular-nums">{rev.likesCount}</span>
                      <span>{isLiked ? 'ร่วมยินดีแล้ว' : 'ร่วมยินดี'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleComments(rev.id)}
                      className="inline-flex items-center gap-1.5 font-medium text-[#ABA3C7] transition-colors hover:text-[#FCEAB7]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span className="font-mono tabular-nums">{rev.commentsCount}</span>
                      <span>{isCommentsOpen ? 'ซ่อนความคิดเห็น' : 'พูดคุย'}</span>
                    </button>
                  </div>

                  {/* Expandable Comments Thread */}
                  {isCommentsOpen && (
                    <div className="mt-3.5 border border-[#E5C170]/18 bg-[#100B24] p-4">
                      {loadingCommentsId === rev.id ? (
                        <p className="text-xs text-[#9E96BC]">กำลังโหลดข้อความพูดคุย...</p>
                      ) : comments.length === 0 ? (
                        <p className="text-xs text-[#9E96BC]">ยังไม่มีความคิดเห็น มาร่วมแสดงความยินดีหรือพูดคุยกันได้ครับ</p>
                      ) : (
                        <ul className="space-y-2.5">
                          {comments.map((c) => {
                            const canDeleteComment = Boolean(
                              user && (user.uid === c.authorId || isAdmin)
                            );
                            return (
                              <li key={c.id} className="flex items-start justify-between gap-2 text-xs leading-relaxed">
                                <div className="min-w-0">
                                  <span className="font-semibold text-[#FCEAB7]">{c.authorName}</span>
                                  <span className="mx-1.5 text-[#4F447A]">·</span>
                                  <span className="text-[#8E86AD]">{formatRelativeTime(c.createdAt)}</span>
                                  <p className="mt-0.5 text-[#D5CFE8]">{c.text}</p>
                                </div>
                                {canDeleteComment && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteComment(rev.id, c.id)}
                                    aria-label="ลบความคิดเห็น"
                                    className="shrink-0 p-1 text-[#7D74A3] transition-colors hover:text-rose-300"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      )}

                      {user ? (
                        <form
                          onSubmit={(e) => handleAddComment(e, rev.id)}
                          className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center"
                        >
                          {isGuestSession && (
                            <input
                              type="text"
                              maxLength={50}
                              value={authorName}
                              onChange={(e) => setAuthorName(e.target.value)}
                              placeholder="ชื่อเล่นของคุณ"
                              className="border border-[#DFB45F]/30 bg-[#171133] px-3 py-2 text-xs text-[#FAF6ED] placeholder:text-[#787099] focus:border-[#F5DC9B] focus:outline-none sm:w-36"
                            />
                          )}
                          <div className="flex min-w-0 flex-1 items-center gap-2">
                            <input
                              type="text"
                              maxLength={300}
                              value={commentDraft}
                              onChange={(e) => setCommentDraft(e.target.value)}
                              placeholder="พิมพ์แสดงความยินดีหรือพูดคุย..."
                              className="min-w-0 flex-1 border border-[#DFB45F]/30 bg-[#171133] px-3 py-2 text-xs text-[#FAF6ED] placeholder:text-[#787099] focus:border-[#F5DC9B] focus:outline-none"
                            />
                            <button
                              type="submit"
                              disabled={sendingComment || !commentDraft.trim()}
                              className="gold-shimmer-btn whitespace-nowrap shrink-0 px-3.5 py-2 text-xs font-semibold text-[#120B26] disabled:opacity-50"
                            >
                              ส่ง
                            </button>
                          </div>
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={handleSignInClick}
                          className="mt-3 text-xs font-medium text-[#F1CE7C] underline underline-offset-4 hover:text-[#FFF0C4]"
                        >
                          เข้าสู่ระบบด้วย Google เพื่อร่วมพูดคุย
                        </button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
