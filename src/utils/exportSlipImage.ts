import { PHRAI_LOGO_SRC } from '../components/PhraiMotifs';
import { SlipCheckOutcome } from './slipHistory';
import { LotteryForecastResult } from './thaiAstrology';

function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Draws the center squircle crop of the attached Phrai Krasip emblem inside a circular gilded medallion.
 */
function drawLogoMedallion(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  radius: number,
  borderColor: string,
  borderWidth: number
): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  // Crop central 62% square to frame the glowing spirit emblem cleanly without outer dark margin
  const base = Math.min(img.width, img.height);
  const cropSize = base * 0.62;
  const sx = (img.width - cropSize) / 2;
  const sy = (img.height - cropSize) / 2;
  ctx.drawImage(img, sx, sy, cropSize, cropSize, cx - radius, cy - radius, radius * 2, radius * 2);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = borderWidth;
  ctx.stroke();
  ctx.restore();
}

async function triggerShareOrDownload(canvas: HTMLCanvasElement, filename: string, shareTitle: string): Promise<void> {
  const dataUrl = canvas.toDataURL('image/png');

  try {
    if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare) {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: shareTitle,
          text: `${shareTitle} — ลองผูกดวงหาเลขเฉพาะตัวได้ที่ พรายกระซิบ`,
          files: [file],
        });
        return;
      }
    }
  } catch {
    // Fall back to direct file download if share cancelled or unsupported
  }

  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  link.click();
}

/**
 * Generates a 9:16 Vertical Story Card (1080×1920) in Midnight Royal Indigo,
 * Luminous Spirit Cyan & Shimmering 24K Gold matching the Phrai Krasip web theme.
 */
export async function downloadStoryCardPng(result: LotteryForecastResult): Promise<void> {
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const logoImg = await loadImageSafe(PHRAI_LOGO_SRC);

  // 1. Background: Deep Midnight Indigo Gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#0C081E');
  bgGrad.addColorStop(0.5, '#161032');
  bgGrad.addColorStop(1, '#1E1442');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Luminous Spirit Cyan & Champagne Gold Crown Glow behind Emblem
  const auraGrad = ctx.createRadialGradient(width / 2, 320, 40, width / 2, 320, 390);
  auraGrad.addColorStop(0, 'rgba(103, 232, 249, 0.24)');
  auraGrad.addColorStop(0.45, 'rgba(232, 196, 114, 0.16)');
  auraGrad.addColorStop(1, 'rgba(22, 16, 50, 0)');
  ctx.fillStyle = auraGrad;
  ctx.fillRect(0, 0, width, 760);

  // Subtle decorative gold rings around emblem
  ctx.save();
  ctx.strokeStyle = 'rgba(232, 196, 114, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(width / 2, 324, 240, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.arc(width / 2, 324, 300, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Outer Shimmering Metallic Gold Border Frame
  const goldFrameGrad = ctx.createLinearGradient(36, 36, width - 36, height - 36);
  goldFrameGrad.addColorStop(0, '#FCEBB8');
  goldFrameGrad.addColorStop(0.45, '#DFB45F');
  goldFrameGrad.addColorStop(0.75, '#FFF0C4');
  goldFrameGrad.addColorStop(1, '#B38028');
  ctx.strokeStyle = goldFrameGrad;
  ctx.lineWidth = 3.5;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  // 2. Top Brand Row
  ctx.fillStyle = '#FCEAB7';
  ctx.font = '600 44px "Noto Serif Thai", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('พรายกระซิบ', width / 2, 130);

  // 3. Spirit Emblem Centerpiece
  if (logoImg) {
    drawLogoMedallion(ctx, logoImg, width / 2, 324, 138, '#F5DC9B', 5);
  }

  // Owner & Draw Date Title (Two Clean Lines)
  ctx.textAlign = 'center';
  if (result.mode === 'personal') {
    ctx.fillStyle = '#F5DC9B';
    ctx.font = '500 26px "IBM Plex Sans Thai", sans-serif';
    ctx.fillText('โพยเลขมงคลของ', width / 2, 498);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 44px "Noto Serif Thai", Georgia, serif';
    ctx.fillText(`คุณ${result.displayName}`, width / 2, 546, width - 140);
  } else {
    ctx.fillStyle = '#F5DC9B';
    ctx.font = '500 26px "IBM Plex Sans Thai", sans-serif';
    ctx.fillText('โพยเสี่ยงทายเปิดดวง', width / 2, 498);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 44px "Noto Serif Thai", Georgia, serif';
    ctx.fillText('รับโชคประจำงวด', width / 2, 546, width - 140);
  }

  ctx.fillStyle = '#E8C472';
  ctx.font = '500 24px "IBM Plex Sans Thai", sans-serif';
  ctx.fillText(
    `งวดวัน${result.guide.drawWeekdayName}ที่ ${result.drawDateLabel}  ·  ${result.guide.lunarPhaseLabel}`,
    width / 2,
    590,
    width - 140
  );

  // 4. Main Velvet-Indigo Lottery Slip Sheet
  const slipX = 76;
  const slipY = 622;
  const slipW = width - 152;
  const slipH = 1086;

  ctx.fillStyle = '#140E2E';
  ctx.fillRect(slipX, slipY, slipW, slipH);
  ctx.strokeStyle = goldFrameGrad;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(slipX, slipY, slipW, slipH);

  // Main 6-Digit Auspicious Number
  ctx.fillStyle = '#F5DC9B';
  ctx.font = '600 26px "IBM Plex Sans Thai", sans-serif';
  ctx.fillText('เลขมงคล · 6 หลักแนะนำ', width / 2, slipY + 72);

  const digits = result.firstPrize6.split('');
  const tileW = 114;
  const tileH = 138;
  const gap = 16;
  const totalW = digits.length * tileW + (digits.length - 1) * gap;
  const startX = (width - totalW) / 2;

  digits.forEach((d, i) => {
    const x = startX + i * (tileW + gap);
    const y = slipY + 106;
    const tileGrad = ctx.createLinearGradient(x, y, x, y + tileH);
    tileGrad.addColorStop(0, '#271B54');
    tileGrad.addColorStop(1, '#150E30');
    ctx.fillStyle = tileGrad;
    ctx.fillRect(x, y, tileW, tileH);
    ctx.strokeStyle = '#E8C472';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x, y, tileW, tileH);

    ctx.fillStyle = '#FCEBB8';
    ctx.font = '700 72px "IBM Plex Mono", monospace';
    ctx.fillText(d, x + tileW / 2, y + 94);
  });

  // Ticket Perforation Divider with Side Notches
  const perfY = slipY + 298;
  ctx.save();
  ctx.strokeStyle = 'rgba(232, 196, 114, 0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(slipX + 26, perfY);
  ctx.lineTo(slipX + slipW - 26, perfY);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#161032';
  ctx.beginPath();
  ctx.arc(slipX, perfY, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(slipX + slipW, perfY, 20, 0, Math.PI * 2);
  ctx.fill();

  // 3 Columns: Front 3, Back 3, Back 2
  const cols = [
    { title: 'เลขมงคล 3 ตัวหน้า', items: result.frontThree, cx: slipX + slipW * 0.19 },
    { title: 'เลขมงคล 3 ตัวท้าย', items: result.backThree, cx: slipX + slipW * 0.5 },
    { title: 'เลขมงคล 2 ตัว', items: result.backTwo, cx: slipX + slipW * 0.81 },
  ];

  cols.forEach((col) => {
    ctx.fillStyle = '#FCEAB7';
    ctx.font = '600 24px "Noto Serif Thai", Georgia, serif';
    ctx.fillText(col.title, col.cx, perfY + 66, 260);

    col.items.forEach((num, idx) => {
      const boxW = 220;
      const boxH = 88;
      const bx = col.cx - boxW / 2;
      const by = perfY + 96 + idx * 108;
      ctx.fillStyle = '#1D1440';
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.strokeStyle = 'rgba(232, 196, 114, 0.52)';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, boxW, boxH);

      ctx.fillStyle = '#FAF6ED';
      ctx.font = '700 48px "IBM Plex Mono", monospace';
      ctx.fillText(num, col.cx, by + 61);
    });
  });

  // Core + Secondary + Avoid Ribbon
  const ribbonY = perfY + 344;
  ctx.fillStyle = '#0F0A24';
  ctx.fillRect(slipX + 36, ribbonY, slipW - 72, 92);
  ctx.strokeStyle = 'rgba(232, 196, 114, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(slipX + 36, ribbonY, slipW - 72, 92);

  ctx.fillStyle = '#FCEAB7';
  ctx.font = '600 25px "IBM Plex Sans Thai", sans-serif';
  ctx.fillText(
    `เลขเด่น  ${result.coreDigits.join(' · ')}    |    เลขรอง  ${result.secondaryDigits.join(' · ')}${
      result.avoidDigit !== null ? `    |    เลี่ยง  ${result.avoidDigit}` : ''
    }`,
    width / 2,
    ribbonY + 56,
    slipW - 110
  );

  // Draw-Day Outfit & Lucky Guide inside Slip
  const guideY = ribbonY + 130;
  ctx.fillStyle = '#1A123B';
  ctx.fillRect(slipX + 36, guideY, slipW - 72, 266);
  ctx.strokeStyle = 'rgba(232, 196, 114, 0.3)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(slipX + 36, guideY, slipW - 72, 266);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#F5DC9B';
  ctx.font = '600 25px "Noto Serif Thai", Georgia, serif';
  ctx.fillText(`เสริมดวงประจำงวด (วัน${result.guide.drawWeekdayName})`, slipX + 70, guideY + 54);

  ctx.fillStyle = '#FAF6ED';
  ctx.font = '500 24px "IBM Plex Sans Thai", sans-serif';
  ctx.fillText(`สีเสื้อมงคล: ${result.guide.luckyColors.join(' · ')}`, slipX + 70, guideY + 108, slipW - 140);
  ctx.fillStyle = '#FDA4AF';
  ctx.fillText(`สีควรเลี่ยง: ${result.guide.avoidColor}`, slipX + 70, guideY + 152, slipW - 140);
  ctx.fillStyle = '#D5CFE8';
  ctx.fillText(`ทิศรับโชค: ${result.guide.luckyDirection}`, slipX + 70, guideY + 196, slipW - 140);
  ctx.fillText(`ช่วงเวลาซื้อ: ${result.guide.bestTime}`, slipX + 70, guideY + 240, slipW - 140);

  // 5. Viral Footer Call-to-Action
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FCEAB7';
  ctx.font = '600 28px "Noto Serif Thai", Georgia, serif';
  ctx.fillText('1 ดวง 1 โพยประจำงวด · กระซิบเลขมงคลเฉพาะตัวที่ พรายกระซิบ', width / 2, 1790, width - 120);

  ctx.fillStyle = '#ABA3C7';
  ctx.font = '400 21px "IBM Plex Sans Thai", sans-serif';
  const hostText = typeof window !== 'undefined' ? window.location.host : 'phrai-krasip';
  ctx.fillText(`${hostText}  ·  เพื่อความบันเทิงและเป็นแนวทางตามหลักโหราศาสตร์ไทย`, width / 2, 1838, width - 120);

  await triggerShareOrDownload(
    canvas,
    `phrai-krasip-story-${result.drawDateLabel.replace(/\s+/g, '-')}.png`,
    `โพยพรายกระซิบ งวด ${result.drawDateLabel}`
  );
}

/**
 * Generates a 9:16 "พรายกระซิบเข้าเป้า!" Victory Share Card matching the midnight-indigo & gold theme.
 */
export async function downloadWinCardPng(
  result: LotteryForecastResult,
  outcome: SlipCheckOutcome
): Promise<void> {
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const logoImg = await loadImageSafe(PHRAI_LOGO_SRC);

  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#0C081E');
  bgGrad.addColorStop(0.5, '#171036');
  bgGrad.addColorStop(1, '#201548');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = '#E8C472';
  ctx.lineWidth = 4;
  ctx.strokeRect(40, 40, width - 80, height - 80);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#F5DC9B';
  ctx.font = '600 34px "IBM Plex Sans Thai", sans-serif';
  ctx.fillText('พรายกระซิบ · ตรวจผลสลากประจำงวด', width / 2, 140);

  if (logoImg) {
    drawLogoMedallion(ctx, logoImg, width / 2, 360, 150, '#FCEAB7', 5);
  }

  ctx.fillStyle = '#FCEBB8';
  ctx.font = '700 68px "Noto Serif Thai", Georgia, serif';
  ctx.fillText('พรายกระซิบเข้าเป้า!', width / 2, 620);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '500 32px "IBM Plex Sans Thai", sans-serif';
  ctx.fillText(
    `${result.mode === 'personal' ? `โพยของคุณ${result.displayName}` : 'โพยเสี่ยงทาย'} · งวด ${result.drawDateLabel}`,
    width / 2,
    682,
    width - 140
  );

  // Matched Prizes Indigo-Gold Card
  const cardX = 96;
  const cardY = 750;
  const cardW = width - 192;
  const cardH = 740;
  ctx.fillStyle = '#140E2E';
  ctx.fillRect(cardX, cardY, cardW, cardH);
  ctx.strokeStyle = '#E8C472';
  ctx.lineWidth = 3;
  ctx.strokeRect(cardX, cardY, cardW, cardH);

  ctx.fillStyle = '#F5DC9B';
  ctx.font = '600 28px "IBM Plex Sans Thai", sans-serif';
  ctx.fillText('รายการที่เข้าเป้าในงวดนี้', width / 2, cardY + 76);

  outcome.matchedItems.slice(0, 4).forEach((item, idx) => {
    const rowY = cardY + 130 + idx * 138;
    ctx.fillStyle = '#1E1542';
    ctx.fillRect(cardX + 44, rowY, cardW - 88, 114);
    ctx.strokeStyle = 'rgba(232, 196, 114, 0.42)';
    ctx.lineWidth = 2;
    ctx.strokeRect(cardX + 44, rowY, cardW - 88, 114);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#FAF6ED';
    ctx.font = '600 28px "Noto Serif Thai", Georgia, serif';
    ctx.fillText(item.prizeName, cardX + 76, rowY + 50, cardW - 320);

    ctx.fillStyle = '#B7B0CE';
    ctx.font = '400 22px "IBM Plex Sans Thai", sans-serif';
    ctx.fillText(item.note, cardX + 76, rowY + 88, cardW - 320);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#FCEBB8';
    ctx.font = '700 44px "IBM Plex Mono", monospace';
    ctx.fillText(item.number, cardX + cardW - 76, rowY + 72);
  });

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FCEAB7';
  ctx.font = '600 30px "Noto Serif Thai", Georgia, serif';
  ctx.fillText('อยากรู้เลขเฉพาะดวงงวดหน้า? ลองผูกดวงที่ พรายกระซิบ', width / 2, 1650, width - 120);

  ctx.fillStyle = '#ABA3C7';
  ctx.font = '400 22px "IBM Plex Sans Thai", sans-serif';
  ctx.fillText(`เลขเด่นประจำงวด: ${result.coreDigits.join(' · ')}  |  เลขรอง: ${result.secondaryDigits.join(' · ')}`, width / 2, 1712);

  await triggerShareOrDownload(
    canvas,
    `phrai-krasip-hit-${result.drawDateLabel.replace(/\s+/g, '-')}.png`,
    `พรายกระซิบเข้าเป้า! งวด ${result.drawDateLabel}`
  );
}
