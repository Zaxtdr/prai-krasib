import { LotteryForecastResult } from './thaiAstrology';

export interface OfficialDrawNumbers {
  firstPrize: string; // 6 digits
  frontThree1: string; // 3 digits (optional)
  frontThree2: string; // 3 digits (optional)
  backThree1: string; // 3 digits (optional)
  backThree2: string; // 3 digits (optional)
  backTwo: string; // 2 digits
}

export interface SlipCheckOutcome {
  checkedAt: number;
  official: OfficialDrawNumbers;
  isHit: boolean;
  isNearMiss: boolean;
  headline: string;
  matchedItems: { prizeName: string; number: string; note: string }[];
}

export interface SavedSlipRecord {
  id: string;
  savedAt: number;
  drawDateISO: string;
  result: LotteryForecastResult;
  checkOutcome?: SlipCheckOutcome;
}

const HISTORY_STORAGE_KEY = 'phrai_krasip_slips_v1';
const MAX_SAVED_SLIPS = 16;

export function loadSavedSlips(): SavedSlipRecord[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSlipToHistory(
  drawDateISO: string,
  result: LotteryForecastResult
): SavedSlipRecord[] {
  const existing = loadSavedSlips();

  // Enforce "1 ดวง 1 โพยประจำงวด": deduplicate same personal owner + same drawDate
  const personalKey =
    result.mode === 'personal' ? `personal|${result.displayName}|${drawDateISO}` : null;

  const filtered = existing.filter((item) => {
    if (personalKey && item.result.mode === 'personal') {
      const itemKey = `personal|${item.result.displayName}|${item.drawDateISO}`;
      if (itemKey === personalKey) return false;
    }
    return true;
  });

  // Preserve previous checkOutcome if re-viewing the same personal slip for the same draw
  const previousSame = personalKey
    ? existing.find(
        (item) =>
          item.result.mode === 'personal' &&
          `personal|${item.result.displayName}|${item.drawDateISO}` === personalKey
      )
    : undefined;

  const newRecord: SavedSlipRecord = {
    id: previousSame?.id ?? `slip-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    savedAt: Date.now(),
    drawDateISO,
    result,
    checkOutcome: previousSame?.checkOutcome,
  };

  const next = [newRecord, ...filtered].slice(0, MAX_SAVED_SLIPS);
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
  return next;
}

export function updateSlipCheckOutcome(
  slipId: string,
  outcome: SlipCheckOutcome
): SavedSlipRecord[] {
  const existing = loadSavedSlips();
  const next = existing.map((item) =>
    item.id === slipId ? { ...item, checkOutcome: outcome } : item
  );
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
  return next;
}

export function deleteSavedSlip(slipId: string): SavedSlipRecord[] {
  const next = loadSavedSlips().filter((item) => item.id !== slipId);
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
  return next;
}

export function checkSlipAgainstOfficialDraw(
  result: LotteryForecastResult,
  official: OfficialDrawNumbers
): SlipCheckOutcome {
  const fp = official.firstPrize.replace(/\D/g, '');
  const b2 = official.backTwo.replace(/\D/g, '');
  const f3List = [official.frontThree1, official.frontThree2]
    .map((s) => s.replace(/\D/g, ''))
    .filter((s) => s.length === 3);
  const b3List = [official.backThree1, official.backThree2]
    .map((s) => s.replace(/\D/g, ''))
    .filter((s) => s.length === 3);

  const matchedItems: { prizeName: string; number: string; note: string }[] = [];
  let isHit = false;
  let isNearMiss = false;

  // 1. Check First Prize (6 digits) & adjacent +-1 & 2/3-digit tail of First Prize
  if (fp.length === 6) {
    if (result.firstPrize6 === fp) {
      isHit = true;
      matchedItems.push({
        prizeName: 'รางวัลที่ 1 ตรงเป๊ะ!',
        number: result.firstPrize6,
        note: 'ตรงครบทั้ง 6 หลัก',
      });
    } else if (Math.abs(parseInt(result.firstPrize6, 10) - parseInt(fp, 10)) === 1) {
      isHit = true;
      matchedItems.push({
        prizeName: 'รางวัลข้างเคียงรางวัลที่ 1',
        number: result.firstPrize6,
        note: `ใกล้เคียงรางวัลที่ 1 (${fp})`,
      });
    } else if (result.firstPrize6.slice(3) === fp.slice(3)) {
      isHit = true;
      matchedItems.push({
        prizeName: 'เลข 3 ตัวบนเข้าเป้า',
        number: fp.slice(3),
        note: 'ตรงท้าย 3 ตัวของรางวัลที่ 1',
      });
    } else if (result.firstPrize6.slice(4) === fp.slice(4)) {
      isHit = true;
      matchedItems.push({
        prizeName: 'เลข 2 ตัวบนเข้าเป้า',
        number: fp.slice(4),
        note: 'ตรงท้าย 2 ตัวของรางวัลที่ 1',
      });
    }
  }

  // 2. Check Front 3 Digits
  result.frontThree.forEach((pick) => {
    if (f3List.includes(pick)) {
      isHit = true;
      matchedItems.push({
        prizeName: 'เลขหน้า 3 ตัว ตรงเป๊ะ',
        number: pick,
        note: 'เข้าเป้าเลขหน้า 3 ตัว',
      });
    } else if (fp.length === 6 && fp.slice(0, 3) === pick) {
      isHit = true;
      matchedItems.push({
        prizeName: 'ตรง 3 ตัวหน้ารางวัลที่ 1',
        number: pick,
        note: 'เข้าเป้าหัวรางวัลที่ 1',
      });
    }
  });

  // 3. Check Back 3 Digits
  result.backThree.forEach((pick) => {
    if (b3List.includes(pick)) {
      isHit = true;
      matchedItems.push({
        prizeName: 'เลขท้าย 3 ตัว ตรงเป๊ะ',
        number: pick,
        note: 'เข้าเป้าเลขท้าย 3 ตัว',
      });
    } else if (fp.length === 6 && fp.slice(3, 6) === pick) {
      isHit = true;
      matchedItems.push({
        prizeName: '3 ตัวบนตรงเป๊ะ',
        number: pick,
        note: 'เข้าเป้าท้าย 3 ตัวรางวัลที่ 1',
      });
    }
  });

  // 4. Check Back 2 Digits (Exact + Reverse + 2-digit top)
  result.backTwo.forEach((pick) => {
    const rev = pick.split('').reverse().join('');
    if (b2.length === 2) {
      if (pick === b2) {
        isHit = true;
        matchedItems.push({
          prizeName: 'เลขท้าย 2 ตัว ตรงเป๊ะ!',
          number: pick,
          note: 'เข้าเป้าเลขท้าย 2 ตัวตรงๆ',
        });
      } else if (rev === b2) {
        isHit = true;
        matchedItems.push({
          prizeName: 'เลขท้าย 2 ตัว (เข้าชุดกันกลับ)',
          number: `${pick} ⇄ ${b2}`,
          note: 'เข้าเป้าเลขกลับ 2 ตัวล่าง',
        });
      }
    }
    if (fp.length === 6) {
      const top2 = fp.slice(4, 6);
      if (pick === top2) {
        isHit = true;
        matchedItems.push({
          prizeName: '2 ตัวบนเข้าเป้า',
          number: pick,
          note: 'ตรงท้าย 2 ตัวรางวัลที่ 1',
        });
      } else if (rev === top2) {
        isHit = true;
        matchedItems.push({
          prizeName: '2 ตัวบน (เข้าชุดกันกลับ)',
          number: `${pick} ⇄ ${top2}`,
          note: 'เข้าเป้าเลขกลับ 2 ตัวบน',
        });
      }
    }
  });

  // 5. Check Core Digits presence if no full number matched (Near Miss / Core Hit)
  if (!isHit) {
    const targetString = `${fp.slice(-2)}${b2}`;
    const matchedCore = result.coreDigits.filter((d) => targetString.includes(String(d)));
    if (matchedCore.length > 0) {
      isNearMiss = true;
      matchedItems.push({
        prizeName: 'เลขเด่นเข้ากระแส',
        number: matchedCore.join(' · '),
        note: 'เลขเด่นประจำดวงติดอยู่ในเลขท้ายรางวัลของงวดนี้',
      });
    }
  }

  let headline = 'งวดนี้ยังไม่เข้าเป้า — เก็บพลังไว้ลุ้นงวดหน้า';
  if (isHit) {
    headline = 'พรายกระซิบเข้าเป้า!';
  } else if (isNearMiss) {
    headline = 'เฉียดฉิว! เลขเด่นประจำดวงมาตรงกระแส';
  }

  return {
    checkedAt: Date.now(),
    official,
    isHit,
    isNearMiss,
    headline,
    matchedItems,
  };
}
