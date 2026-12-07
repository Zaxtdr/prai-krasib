import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

export interface AppStatsData {
  totalUsers: number;
  totalSlips: number;
  totalReviews: number;
  totalWins: number;
}

export interface ReviewItem {
  id: string;
  authorId: string;
  authorName: string;
  rating: number;
  didWin: boolean;
  prizeLabel: string;
  drawDateLabel: string;
  luckyNumberHit: string;
  message: string;
  likesCount: number;
  commentsCount: number;
  isPublished: boolean;
  createdAt: Timestamp | null;
}

export interface ReviewCommentItem {
  id: string;
  reviewId: string;
  authorId: string;
  authorName: string;
  text: string;
  isPublished: boolean;
  createdAt: Timestamp | null;
}

export interface NewReviewInput {
  authorName: string;
  rating: number;
  didWin: boolean;
  prizeLabel: string;
  drawDateLabel: string;
  luckyNumberHit: string;
  message: string;
}

function sanitizeString(input: string, maxLen: number): string {
  return input.trim().slice(0, maxLen);
}

function generateSafeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '');
}

/**
 * Subscribe to the global usage statistics document (1 lightweight document read).
 */
export function subscribeToAppStats(
  onData: (stats: AppStatsData) => void
): () => void {
  const statsPath = 'appStats/global';
  const ref = doc(db, 'appStats', 'global');
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        onData({
          totalUsers: typeof d.totalUsers === 'number' ? d.totalUsers : 0,
          totalSlips: typeof d.totalSlips === 'number' ? d.totalSlips : 0,
          totalReviews: typeof d.totalReviews === 'number' ? d.totalReviews : 0,
          totalWins: typeof d.totalWins === 'number' ? d.totalWins : 0,
        });
      } else {
        onData({ totalUsers: 0, totalSlips: 0, totalReviews: 0, totalWins: 0 });
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, statsPath);
    }
  );
}

function isAllowedMember(user: User): boolean {
  return Boolean(user.isAnonymous || user.emailVerified);
}

function isCurrentAuthUid(uid: string): boolean {
  return Boolean(auth.currentUser && auth.currentUser.uid === uid);
}

/**
 * Counts each authenticated member (anonymous or Google-verified) once in `memberVisits/{uid}`
 * and atomically increments `appStats/global.totalUsers`.
 */
export async function registerMemberVisit(user: User): Promise<void> {
  if (!isAllowedMember(user) || !isCurrentAuthUid(user.uid)) return;
  const memberPath = `memberVisits/${user.uid}`;
  const memberRef = doc(db, 'memberVisits', user.uid);
  const statsRef = doc(db, 'appStats', 'global');

  try {
    await user.getIdToken();
    if (!isCurrentAuthUid(user.uid)) return;

    const [memberSnap, statsSnap] = await Promise.all([getDoc(memberRef), getDoc(statsRef)]);
    if (!isCurrentAuthUid(user.uid) || memberSnap.exists()) return;

    const safeName = sanitizeString(user.displayName || 'สมาชิกพรายกระซิบ', 60) || 'สมาชิกพรายกระซิบ';
    const batch = writeBatch(db);
    batch.set(memberRef, {
      userId: user.uid,
      displayName: safeName,
      slipsOpened: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (statsSnap.exists()) {
      batch.update(statsRef, {
        totalUsers: increment(1),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(statsRef, {
        totalUsers: 1,
        totalSlips: 0,
        totalReviews: 0,
        totalWins: 0,
        updatedAt: serverTimestamp(),
      });
    }

    if (!isCurrentAuthUid(user.uid)) return;
    await batch.commit();
  } catch (error) {
    // Ignore benign race if auth session rotated to another UID mid-flight
    if (!isCurrentAuthUid(user.uid)) return;
    handleFirestoreError(error, OperationType.WRITE, memberPath);
  }
}

/**
 * Increments global `totalSlips` and member's `slipsOpened` when a member reveals a slip.
 */
export async function recordSlipOpened(user: User): Promise<void> {
  if (!isAllowedMember(user) || !isCurrentAuthUid(user.uid)) return;
  const statsPath = 'appStats/global';
  const statsRef = doc(db, 'appStats', 'global');
  const memberRef = doc(db, 'memberVisits', user.uid);

  try {
    await user.getIdToken();
    if (!isCurrentAuthUid(user.uid)) return;

    const [statsSnap, memberSnap] = await Promise.all([getDoc(statsRef), getDoc(memberRef)]);
    if (!isCurrentAuthUid(user.uid)) return;

    const batch = writeBatch(db);

    if (statsSnap.exists()) {
      batch.update(statsRef, {
        totalSlips: increment(1),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(statsRef, {
        totalUsers: memberSnap.exists() ? 0 : 1,
        totalSlips: 1,
        totalReviews: 0,
        totalWins: 0,
        updatedAt: serverTimestamp(),
      });
    }

    if (memberSnap.exists()) {
      batch.update(memberRef, {
        slipsOpened: increment(1),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(memberRef, {
        userId: user.uid,
        displayName: sanitizeString(user.displayName || 'สมาชิกพรายกระซิบ', 60) || 'สมาชิกพรายกระซิบ',
        slipsOpened: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (!isCurrentAuthUid(user.uid)) return;
    await batch.commit();
  } catch (error) {
    if (!isCurrentAuthUid(user.uid)) return;
    handleFirestoreError(error, OperationType.WRITE, statsPath);
  }
}

/**
 * Subscribe to the latest published community reviews (bounded by limit(50), sorted newest-first client-side).
 */
export function subscribeToReviews(
  onData: (reviews: ReviewItem[]) => void
): () => void {
  const path = 'reviews';
  const q = query(
    collection(db, path),
    where('isPublished', '==', true),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: ReviewItem[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          authorId: String(data.authorId ?? ''),
          authorName: String(data.authorName ?? 'ผู้ใช้งาน'),
          rating: typeof data.rating === 'number' ? data.rating : 5,
          didWin: Boolean(data.didWin),
          prizeLabel: String(data.prizeLabel ?? ''),
          drawDateLabel: String(data.drawDateLabel ?? ''),
          luckyNumberHit: String(data.luckyNumberHit ?? ''),
          message: String(data.message ?? ''),
          likesCount: typeof data.likesCount === 'number' ? data.likesCount : 0,
          commentsCount: typeof data.commentsCount === 'number' ? data.commentsCount : 0,
          isPublished: Boolean(data.isPublished),
          createdAt: (data.createdAt as Timestamp | null) ?? null,
        };
      });
      items.sort((a, b) => {
        const ta = a.createdAt ? a.createdAt.toMillis() : Date.now();
        const tb = b.createdAt ? b.createdAt.toMillis() : Date.now();
        return tb - ta;
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

/**
 * Creates a new community review and atomically increments `appStats/global` counters.
 */
export async function createCommunityReview(
  user: User,
  input: NewReviewInput
): Promise<void> {
  const reviewId = generateSafeDocId('rev');
  const reviewPath = `reviews/${reviewId}`;
  const reviewRef = doc(db, 'reviews', reviewId);
  const statsRef = doc(db, 'appStats', 'global');

  const safeAuthorName = sanitizeString(input.authorName || user.displayName || 'สมาชิกพรายกระซิบ', 50);
  const safeMessage = sanitizeString(input.message, 500);
  const safePrize = input.didWin ? sanitizeString(input.prizeLabel || 'เข้าเป้ารางวัล', 60) : '';
  const safeHitNum = input.didWin ? sanitizeString(input.luckyNumberHit.replace(/[^\d\s\-/]/g, ''), 12) : '';
  const safeDrawLabel = sanitizeString(input.drawDateLabel || 'งวดล่าสุด', 40);
  const safeRating = Math.max(1, Math.min(5, Math.round(input.rating)));

  try {
    const statsSnap = await getDoc(statsRef);
    const batch = writeBatch(db);

    batch.set(reviewRef, {
      authorId: user.uid,
      authorName: safeAuthorName.length >= 1 ? safeAuthorName : 'สมาชิก',
      rating: safeRating,
      didWin: Boolean(input.didWin),
      prizeLabel: safePrize,
      drawDateLabel: safeDrawLabel,
      luckyNumberHit: safeHitNum,
      message: safeMessage,
      likesCount: 0,
      commentsCount: 0,
      isPublished: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (statsSnap.exists()) {
      if (input.didWin) {
        batch.update(statsRef, {
          totalReviews: increment(1),
          totalWins: increment(1),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.update(statsRef, {
          totalReviews: increment(1),
          updatedAt: serverTimestamp(),
        });
      }
    } else {
      batch.set(statsRef, {
        totalUsers: 1,
        totalSlips: 0,
        totalReviews: 1,
        totalWins: input.didWin ? 1 : 0,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, reviewPath);
  }
}

/**
 * Checks whether the current user has liked a specific review.
 */
export async function checkUserLikedReview(reviewId: string, userId: string): Promise<boolean> {
  if (!isCurrentAuthUid(userId)) return false;
  const likePath = `reviews/${reviewId}/likes/${userId}`;
  try {
    const snap = await getDoc(doc(db, 'reviews', reviewId, 'likes', userId));
    return snap.exists();
  } catch (error) {
    if (!isCurrentAuthUid(userId)) return false;
    handleFirestoreError(error, OperationType.GET, likePath);
  }
}

/**
 * Atomically toggles like/unlike on a review using writeBatch (`existsAfter` verified in rules).
 */
export async function toggleReviewLike(
  reviewId: string,
  user: User
): Promise<boolean> {
  const activeUser = auth.currentUser ?? user;
  const likePath = `reviews/${reviewId}/likes/${activeUser.uid}`;
  const likeRef = doc(db, 'reviews', reviewId, 'likes', activeUser.uid);
  const reviewRef = doc(db, 'reviews', reviewId);

  try {
    const likeSnap = await getDoc(likeRef);
    const batch = writeBatch(db);

    if (likeSnap.exists()) {
      batch.delete(likeRef);
      batch.update(reviewRef, {
        likesCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      return false;
    } else {
      batch.set(likeRef, {
        userId: activeUser.uid,
        reviewId,
        createdAt: serverTimestamp(),
      });
      batch.update(reviewRef, {
        likesCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      return true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, likePath);
  }
}

/**
 * Loads comments for a single review on demand (quota-efficient one-time read, bounded & sorted oldest-first).
 */
export async function loadReviewComments(reviewId: string): Promise<ReviewCommentItem[]> {
  const commentsPath = `reviews/${reviewId}/comments`;
  try {
    const q = query(
      collection(db, 'reviews', reviewId, 'comments'),
      where('isPublished', '==', true),
      limit(50)
    );
    const snap = await getDocs(q);
    const comments: ReviewCommentItem[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        reviewId: String(data.reviewId ?? reviewId),
        authorId: String(data.authorId ?? ''),
        authorName: String(data.authorName ?? 'สมาชิก'),
        text: String(data.text ?? ''),
        isPublished: Boolean(data.isPublished),
        createdAt: (data.createdAt as Timestamp | null) ?? null,
      };
    });
    comments.sort((a, b) => {
      const ta = a.createdAt ? a.createdAt.toMillis() : Date.now();
      const tb = b.createdAt ? b.createdAt.toMillis() : Date.now();
      return ta - tb;
    });
    return comments;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, commentsPath);
  }
}

/**
 * Adds a comment under a review (supports custom nickname for anonymous users) and atomically increments `commentsCount`.
 */
export async function addReviewComment(
  reviewId: string,
  user: User,
  text: string,
  customAuthorName?: string
): Promise<void> {
  const commentId = generateSafeDocId('cmt');
  const commentPath = `reviews/${reviewId}/comments/${commentId}`;
  const commentRef = doc(db, 'reviews', reviewId, 'comments', commentId);
  const reviewRef = doc(db, 'reviews', reviewId);

  const safeText = sanitizeString(text, 300);
  const safeAuthor =
    sanitizeString(customAuthorName || user.displayName || 'สมาชิกพรายกระซิบ', 50) || 'สมาชิก';

  try {
    const batch = writeBatch(db);
    batch.set(commentRef, {
      reviewId,
      authorId: user.uid,
      authorName: safeAuthor,
      text: safeText,
      isPublished: true,
      createdAt: serverTimestamp(),
    });
    batch.update(reviewRef, {
      commentsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, commentPath);
  }
}

export async function removeReview(reviewId: string): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function removeReviewComment(
  reviewId: string,
  commentId: string,
  decrementAsAdmin: boolean
): Promise<void> {
  const path = `reviews/${reviewId}/comments/${commentId}`;
  const commentRef = doc(db, 'reviews', reviewId, 'comments', commentId);
  try {
    if (decrementAsAdmin) {
      const reviewRef = doc(db, 'reviews', reviewId);
      const reviewSnap = await getDoc(reviewRef);
      const batch = writeBatch(db);
      batch.delete(commentRef);
      if (reviewSnap.exists()) {
        const currentCount = Number(reviewSnap.data().commentsCount ?? 0);
        if (currentCount > 0) {
          batch.update(reviewRef, {
            commentsCount: increment(-1),
            updatedAt: serverTimestamp(),
          });
        }
      }
      await batch.commit();
    } else {
      await deleteDoc(commentRef);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
