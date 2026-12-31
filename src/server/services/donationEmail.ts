/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { existsSync } from 'node:fs';
import path from 'node:path';
import nodemailer, { type SendMailOptions } from 'nodemailer';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import type { DonationRecord } from '../db/repository';
import { amountToIndianWords } from '../../utils/donationReceipt';
import { DEFAULT_DONATION_CONFIG } from '../../config/festivalConfig';
import { repository } from '../db/repository';

const PURPOSE_LABELS_EN: Record<string, string> = {
  general: 'General Seva & Mela Support',
  prasad: 'Free Prasad & Soop Distribution',
  water: 'Clean Drinking Water & Sanitation',
  medical: 'Medical & First Aid Camp',
  shelter: 'Shelter & Pilgrim Helpdesk',
};

const PURPOSE_LABELS_HI: Record<string, string> = {
  general: 'सामान्य जनसेवा एवं मेला सहयोग',
  prasad: 'निःशुल्क महाप्रसाद व सूप सेवा',
  water: 'स्वच्छ पेयजल व स्वच्छता',
  medical: 'चिकित्सा व प्राथमिक उपचार शिविर',
  shelter: 'विश्राम गृह व सहायता केंद्र',
};

export interface SmtpConfig {
  enabled: boolean;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
}

export function getSmtpConfig(): SmtpConfig {
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');
  const rawHost = (process.env.SMTP_HOST || '').trim();
  const isPlaceholder = (v: string) =>
    !v || /placeholder|replace|your_|example|change.?me/i.test(v);

  const host = rawHost || (user.toLowerCase().endsWith('@gmail.com') ? 'smtp.gmail.com' : '');
  const portRaw = Number(process.env.SMTP_PORT || (host === 'smtp.gmail.com' ? 465 : 587));
  const port = Number.isFinite(portRaw) && portRaw > 0 ? portRaw : 465;
  const secure =
    process.env.SMTP_SECURE !== undefined
      ? /^(true|1|yes)$/i.test(process.env.SMTP_SECURE.trim())
      : port === 465;
  const from =
    (process.env.SMTP_FROM || '').trim() ||
    (user ? `"DEO CHHATH SEVA" <${user}>` : '');

  const enabled = !isPlaceholder(host) && !isPlaceholder(user) && !isPlaceholder(pass) && Boolean(from);
  return { enabled, host, port, secure, user, pass, from };
}

function formatIstDateTime(iso: string): string {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date) + ' IST';
  } catch {
    return date.toISOString();
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getIndianFinancialYear(iso: string): string {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return 'FY 2026-27';
  const year = d.getFullYear();
  const month = d.getMonth() + 1; // 1-12
  const startYear = month >= 4 ? year : year - 1;
  return `FY ${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
}

export interface DonationPdfMeta {
  organizationName: string;
  cinNumber: string;
  registeredAddress: string;
  contactEmail: string;
  contactPhone: string;
  foundationPan: string;
  reg12aNumber: string;
  reg80gNumber: string;
  csrRegNumber: string;
  acceptsCsr: boolean;
  signatoryName: string;
  signatoryTitle: string;
  accountHolder: string;
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  bankSummary: string;
}

async function resolveDonationPdfMeta(): Promise<DonationPdfMeta> {
  const stored = await repository.getFestivalConfig().catch(() => null);
  const d = stored?.donation;
  const accountHolder = (
    d?.accountHolder ||
    DEFAULT_DONATION_CONFIG.accountHolder ||
    d?.payeeName ||
    DEFAULT_DONATION_CONFIG.payeeName
  ).trim();
  const bankName = (d?.bankName || DEFAULT_DONATION_CONFIG.bankName).trim();
  const accNo = (d?.accountNumber || DEFAULT_DONATION_CONFIG.accountNumber).trim();
  const ifsc = (d?.ifscCode || DEFAULT_DONATION_CONFIG.ifscCode).trim();
  const bankSummary =
    accNo || ifsc
      ? `Account Name: ${accountHolder}  |  ${bankName}  |  A/C: ${accNo || '-'}  |  IFSC: ${ifsc || '-'}`
      : '';

  return {
    organizationName: (d?.payeeName || DEFAULT_DONATION_CONFIG.payeeName).trim(),
    cinNumber: (d?.cinNumber || DEFAULT_DONATION_CONFIG.cinNumber || '').trim().toUpperCase(),
    registeredAddress: (
      d?.registeredAddress ||
      DEFAULT_DONATION_CONFIG.registeredAddress ||
      'Deo, Aurangabad, Bihar - 824202'
    ).trim(),
    contactEmail: (d?.contactEmail || DEFAULT_DONATION_CONFIG.contactEmail).trim(),
    contactPhone: (d?.contactPhone || '').trim(),
    foundationPan: (d?.foundationPan || '').trim().toUpperCase(),
    reg12aNumber: (d?.reg12aNumber || '').trim().toUpperCase(),
    reg80gNumber: (d?.reg80gNumber || '').trim().toUpperCase(),
    csrRegNumber: (d?.csrRegNumber || '').trim().toUpperCase(),
    acceptsCsr: d?.acceptsCsr !== false,
    signatoryName: (d?.signatoryName || DEFAULT_DONATION_CONFIG.signatoryName || 'Saurav Agrawal').trim(),
    signatoryTitle: (d?.signatoryTitle || DEFAULT_DONATION_CONFIG.signatoryTitle || 'Director').trim(),
    accountHolder,
    bankName,
    accountNumber: accNo,
    ifscCode: ifsc,
    bankSummary,
  };
}

/**
 * Generates a crisp, single-page A4 heritage donation receipt PDF Buffer using PDFKit.
 */
export async function generateDonationReceiptPdf(
  record: DonationRecord,
  meta: DonationPdfMeta
): Promise<Buffer> {
  // Pre-generate crisp offline verification QR code (encodes portal + reference code)
  const verifyUrl = `https://seva.nextgendevbhoomi.org/?ref=${encodeURIComponent(record.referenceCode)}`;
  let qrBuffer: Buffer | null = null;
  try {
    qrBuffer = await QRCode.toBuffer(verifyUrl, {
      type: 'png',
      width: 240,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#171D38', light: '#FFFFFF' },
    });
  } catch (err) {
    console.warn('[PDF Receipt] QR generation skipped:', err);
  }

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 0,
      autoFirstPage: true,
      info: {
        Title: `Receipt-${record.referenceCode}`,
        Author: meta.organizationName,
        Subject: `Official Seva Contribution Receipt (${record.referenceCode})`,
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const W = 595.28; // A4 width pt
    const H = 841.89; // A4 height pt

    // Cream parchment canvas
    doc.rect(0, 0, W, H).fill('#FFFFFF');
    doc.rect(24, 24, W - 48, H - 48).fill('#FFFDF8');

    // Outer royal navy frame + inner antique brass frame
    doc.lineWidth(2.4).strokeColor('#172347').rect(24, 24, W - 48, H - 48).stroke();
    doc.lineWidth(1.2).strokeColor('#C99A2E').rect(31, 31, W - 62, H - 62).stroke();

    // Decorative corner accents + heritage diamonds
    doc.lineWidth(2.6).strokeColor('#B45309');
    const corners: Array<[number, number, number, number]> = [
      [34, 34, 1, 1],
      [W - 34, 34, -1, 1],
      [34, H - 34, 1, -1],
      [W - 34, H - 34, -1, -1],
    ];
    for (const [cx, cy, dx, dy] of corners) {
      doc.moveTo(cx, cy + dy * 18).lineTo(cx, cy).lineTo(cx + dx * 18, cy).stroke();
      doc.save();
      doc.fillColor('#C99A2E');
      const ox = cx + dx * 6;
      const oy = cy + dy * 6;
      doc.polygon([ox, oy - 2.6], [ox + 2.6, oy], [ox, oy + 2.6], [ox - 2.6, oy]).fill();
      doc.restore();
    }

    // Header navy banner (rich, balanced royal crest proportions — zero empty corners!)
    doc.rect(32, 32, W - 64, 124).fill('#171D38');
    // Subtle top + bottom antique gold rails
    doc.rect(32, 32, W - 64, 2.5).fill('#E7C266');
    doc.rect(32, 154, W - 64, 3).fill('#E7C266');

    // Top mantra line + delicate gold hairline rule with center diamond
    doc
      .font('Helvetica-Bold')
      .fontSize(7.6)
      .fillColor('#F3DC9B')
      .text('OM SURYAYA NAMAH  •  JAI CHHATHI MAIYA  •  SECTION 8 NON-PROFIT COMPANY', 48, 40, {
        width: W - 96,
        align: 'center',
      });
    doc.save();
    doc.opacity(0.5);
    doc.lineWidth(0.75).strokeColor('#E7C266');
    doc.moveTo(56, 53).lineTo(W / 2 - 8, 53).stroke();
    doc.moveTo(W / 2 + 8, 53).lineTo(W - 56, 53).stroke();
    doc.fillColor('#E7C266');
    doc.polygon([W / 2, 50], [W / 2 + 3.5, 53], [W / 2, 56], [W / 2 - 3.5, 53]).fill();
    doc.restore();

    // Resolve branding images cleanly (both NGO emblem + Deo Chhath Seva app logo)
    const emblemPath = path.resolve(process.cwd(), 'public', 'branding', 'nextgen-foundation-emblem.png');
    const chhathLogoOptPath = path.resolve(process.cwd(), 'public', 'branding', 'deo-chhath-seva-logo-opt.jpg');
    const chhathLogoPngPath = path.resolve(process.cwd(), 'public', 'branding', 'deo-chhath-seva-logo.png');
    const chhathLogoPath = existsSync(chhathLogoOptPath) ? chhathLogoOptPath : chhathLogoPngPath;
    const sealPath = path.resolve(process.cwd(), 'public', 'branding', 'nextgen-official-seal.png');
    const signaturePath = path.resolve(process.cwd(), 'public', 'branding', 'nextgen-signature.png');
    const hasEmblem = existsSync(emblemPath);
    const hasChhathLogo = existsSync(chhathLogoPath);

    // Subtle vertical divider ticks inside banner for museum-grade structure
    doc.save();
    doc.opacity(0.28);
    doc.lineWidth(0.8).strokeColor('#E7C266');
    if (hasEmblem) {
      doc.moveTo(128, 66).lineTo(128, 140).stroke();
    }
    if (hasChhathLogo) {
      doc.moveTo(W - 128, 66).lineTo(W - 128, 140).stroke();
    }
    doc.restore();

    // Left Logo: Large Circular NGO Emblem (cleanly clipped inside gold ring)
    if (hasEmblem) {
      doc.save();
      doc.circle(80, 103, 38).fill('#FFFFFF');
      doc.restore();
      doc.save();
      doc.circle(80, 103, 37).clip();
      try {
        doc.image(emblemPath, 43, 66, { fit: [74, 74], align: 'center', valign: 'center' });
      } catch (err) {
        console.warn('[PDF Receipt] NGO emblem render failed:', err);
      }
      doc.restore();
      doc.lineWidth(1.8).strokeColor('#E7C266').circle(80, 103, 38).stroke();
    }

    // Right Logo: Matching Large Deo Chhath Seva Badge (cleanly clipped to r=13 — zero corner bleed!)
    if (hasChhathLogo) {
      const rx = W - 118;
      const ryLogo = 65;
      doc.save();
      doc.roundedRect(rx, ryLogo, 76, 76, 13).fill('#FFFFFF');
      doc.restore();
      doc.save();
      doc.roundedRect(rx + 1, ryLogo + 1, 74, 74, 12).clip();
      try {
        doc.image(chhathLogoPath, rx + 3, ryLogo + 3, { fit: [70, 70], align: 'center', valign: 'center' });
      } catch (err) {
        console.warn('[PDF Receipt] Deo Chhath logo render failed:', err);
      }
      doc.restore();
      doc.lineWidth(1.8).strokeColor('#E7C266').roundedRect(rx, ryLogo, 76, 76, 13).stroke();
    }

    // Centered Organization Title, Tagline, HIGHLIGHTED CIN BOX, Address & Official URLs
    const textX = hasEmblem || hasChhathLogo ? 132 : 48;
    const textW = hasEmblem || hasChhathLogo ? W - 264 : W - 96;

    doc.font('Helvetica-Bold').fontSize(15.2).fillColor('#FFFFFF').text(meta.organizationName, textX, 63, {
      width: textW,
      align: 'center',
    });
    doc.font('Helvetica-Bold').fontSize(8.8).fillColor('#FDE68A').text('DEO CHHATH SEVA  •  Building a Resilient Future', textX, 82, {
      width: textW,
      align: 'center',
    });

    // Highlighted CIN (+ PAN if configured) Badge Pill — immediately visible & official!
    const regLine = [
      meta.cinNumber ? `CIN: ${meta.cinNumber}` : '',
      meta.foundationPan ? `PAN: ${meta.foundationPan}` : '',
    ].filter(Boolean).join('   |   ') || 'Registered Non-Profit Foundation';
    const cinFontSize = meta.foundationPan ? 7.3 : 8.1;
    doc.font('Helvetica-Bold').fontSize(cinFontSize);
    const cinTextW = doc.widthOfString(regLine);
    const cinPillW = Math.min(textW - 12, cinTextW + 26);
    const cinPillX = textX + (textW - cinPillW) / 2;
    const cinPillY = 96;
    doc.roundedRect(cinPillX, cinPillY, cinPillW, 18, 9).fill('#253161');
    doc.lineWidth(1.1).strokeColor('#F3DC9B').roundedRect(cinPillX, cinPillY, cinPillW, 18, 9).stroke();
    doc.font('Helvetica-Bold').fontSize(cinFontSize).fillColor('#FEF3C7').text(regLine, cinPillX, cinPillY + 5.2, {
      width: cinPillW,
      align: 'center',
    });

    doc.font('Helvetica-Bold').fontSize(7.6).fillColor('#FFFFFF').text(
      `${meta.registeredAddress}${meta.contactPhone ? `  •  ${meta.contactPhone}` : ''}`,
      textX,
      119,
      { width: textW, align: 'center' }
    );
    doc.font('Helvetica').fontSize(6.9).fillColor('#F3DC9B').text(
      `${meta.contactEmail}  •  seva.nextgendevbhoomi.org  •  nextgendevbhoomi.org`,
      textX,
      132,
      { width: textW, align: 'center' }
    );

    // Clean 12A / 80G / CSR Status Trust Strip + Verified Receipt Pill (with crisp vector checkmark!)
    const isVerified = record.status === 'VERIFIED' || record.status === 'RECEIPT_SENT';
    const trustTags: string[] = [
      meta.reg12aNumber ? `12A: ${meta.reg12aNumber}` : '12A Approved',
      meta.reg80gNumber ? `80G: ${meta.reg80gNumber}` : '80G Eligible',
      meta.acceptsCsr
        ? meta.csrRegNumber
          ? `CSR-1: ${meta.csrRegNumber}`
          : 'CSR Funding Accepted'
        : '',
    ].filter(Boolean);
    doc.roundedRect(48, 166, W - 96, 23, 6).fill('#FEF9EC');
    doc.lineWidth(0.8).strokeColor('#C99A2E').roundedRect(48, 166, W - 96, 23, 6).stroke();
    doc
      .font('Helvetica-Bold')
      .fontSize(7.8)
      .fillColor('#172347')
      .text(trustTags.join('   •   '), 58, 174, { width: W - 230, align: 'left' });

    const pillX = W - 163;
    const pillW = 108;
    doc.roundedRect(pillX, 168.5, pillW, 18, 9).fill(isVerified ? '#065F46' : '#92400E');
    doc.lineWidth(0.9).strokeColor(isVerified ? '#6EE7B7' : '#FCD34D').roundedRect(pillX, 168.5, pillW, 18, 9).stroke();
    if (isVerified) {
      doc.save();
      doc.lineWidth(1.5).strokeColor('#FFFFFF').lineCap('round').lineJoin('round');
      doc.moveTo(pillX + 12, 177.5).lineTo(pillX + 15.2, 180.7).lineTo(pillX + 20.5, 174.5).stroke();
      doc.restore();
      doc.font('Helvetica-Bold').fontSize(7.1).fillColor('#FFFFFF').text('VERIFIED RECEIPT', pillX + 23, 174, {
        width: pillW - 29,
        align: 'center',
      });
    } else {
      doc.font('Helvetica-Bold').fontSize(7.1).fillColor('#FFFFFF').text('PENDING REVIEW', pillX, 174, {
        width: pillW,
        align: 'center',
      });
    }

    // Receipt heading bar
    doc.font('Helvetica-Bold').fontSize(12.8).fillColor('#172347').text('OFFICIAL DONATION / CSR CONTRIBUTION RECEIPT', 48, 199, {
      width: W - 96,
      align: 'center',
    });
    doc.lineWidth(1.1).strokeColor('#C99A2E').moveTo(165, 216).lineTo(W - 165, 216).stroke();

    // Metadata 2x2 Grid with gold left accent bars (includes Financial Year!)
    const fy = getIndianFinancialYear(record.verifiedAt || record.createdAt);
    const metaY = 226;
    const cellW = (W - 96 - 12) / 2;
    const metaItems: Array<[string, string, number, number]> = [
      ['RECEIPT / REF NO.  &  FINANCIAL YEAR', `${record.referenceCode}   (${fy})`, 48, metaY],
      ['DATE & TIME (IST)', formatIstDateTime(record.verifiedAt || record.createdAt), 48 + cellW + 12, metaY],
      ['PAYMENT MODE', record.paymentMode, 48, metaY + 41],
      ['PAYMENT / UTR REFERENCE', record.utrReference || '—', 48 + cellW + 12, metaY + 41],
    ];
    for (const [label, val, x, y] of metaItems) {
      doc.roundedRect(x, y, cellW, 34, 6).fill('#FAF4EA');
      doc.lineWidth(0.8).strokeColor('#E7C266').roundedRect(x, y, cellW, 34, 6).stroke();
      doc.roundedRect(x + 2, y + 6, 2.8, 22, 1.4).fill('#C99A2E');
      doc.font('Helvetica-Bold').fontSize(6.5).fillColor('#8B5E2A').text(label, x + 12, y + 6);
      doc.font('Helvetica-Bold').fontSize(9).fillColor('#171D38').text(val, x + 12, y + 17, { width: cellW - 22, ellipsis: true });
    }

    // Donor Details Section (clean, crisp official rows — Sankalp/Note omitted from formal PDF)
    let curY = 313;
    doc.font('Helvetica-Bold').fontSize(9).fillColor('#C85518').text('DONOR & SEVA DETAILS', 48, curY);
    curY += 15;

    const detailRows: Array<{ lbl: string; val: string; h: number }> = [
      { lbl: 'Donor Name', val: record.donorName, h: 26 },
      { lbl: 'Mobile Number', val: `+91 ${record.phone}`, h: 26 },
      { lbl: 'Email Address', val: record.email || '—', h: 26 },
      { lbl: 'City / Village', val: record.city || '—', h: 26 },
      { lbl: 'Seva Purpose', val: PURPOSE_LABELS_EN[record.purpose] || record.purpose, h: 26 },
    ];
    if (record.pan) {
      detailRows.push({ lbl: 'PAN Number', val: record.pan.toUpperCase(), h: 26 });
    }

    const tableW = W - 96;
    const tableTopY = curY;
    const tableH = detailRows.reduce((sum, r) => sum + r.h, 0);

    // 1. Draw table row backgrounds & borders first
    let ry = tableTopY;
    for (let i = 0; i < detailRows.length; i++) {
      const r = detailRows[i];
      doc.rect(48, ry, tableW, r.h).fill(i % 2 === 0 ? '#FFFFFF' : '#FAF7F0');
      doc.lineWidth(0.5).strokeColor('#E5DEC9').rect(48, ry, tableW, r.h).stroke();
      ry += r.h;
    }

    // 2. Refined 7.5% NGO emblem watermark ABOVE row fills and BELOW crisp black text
    if (hasEmblem) {
      const wmSize = Math.min(154, tableH + 18);
      doc.save();
      doc.opacity(0.075);
      try {
        doc.image(emblemPath, W / 2 - wmSize / 2, tableTopY + (tableH - wmSize) / 2, {
          fit: [wmSize, wmSize],
          align: 'center',
          valign: 'center',
        });
      } catch (err) {
        console.warn('[PDF Receipt] watermark render failed:', err);
      }
      doc.restore();
    }

    // Adjust text vertical centering cleanly inside 26pt rows
    ry = tableTopY;
    for (let i = 0; i < detailRows.length; i++) {
      const r = detailRows[i];
      doc.font('Helvetica-Bold').fontSize(8.8).fillColor('#57534E').text(r.lbl, 60, ry + 8, { width: 148 });
      doc.font('Helvetica-Bold').fontSize(9.2).fillColor('#1E1916').text(r.val, 214, ry + 8, {
        width: tableW - 178,
        height: r.h - 10,
        ellipsis: true,
        lineGap: 1.5,
      });
      ry += r.h;
    }
    curY = tableTopY + tableH;

    // Grand Amount Box (rich balanced left subtitle + bold hero INR amount!)
    curY += 14;
    doc.roundedRect(48, curY, tableW, 68, 10).fill('#171D38');
    doc.lineWidth(1.8).strokeColor('#E7C266').roundedRect(48, curY, tableW, 68, 10).stroke();

    doc.font('Helvetica-Bold').fontSize(7.1).fillColor('#F3DC9B').text('RECEIVED WITH GRATITUDE (IN WORDS)', 66, curY + 11);
    doc
      .font('Helvetica-Bold')
      .fontSize(10.2)
      .fillColor('#FFFFFF')
      .text(amountToIndianWords(Number(record.amountInr)), 66, curY + 25, { width: tableW - 210 });
    doc
      .font('Helvetica')
      .fontSize(7.2)
      .fillColor('#CBD5E1')
      .text('Supporting Free Seva, Prasad, Drinking Water & Pilgrim Aid at Deo', 66, curY + 46, { width: tableW - 210 });

    doc.font('Helvetica-Bold').fontSize(7.1).fillColor('#FDE68A').text('CONTRIBUTION AMOUNT', W - 212, curY + 13, {
      width: 150,
      align: 'right',
    });
    doc
      .font('Helvetica-Bold')
      .fontSize(20)
      .fillColor('#F3DC9B')
      .text(`INR ${Math.round(Number(record.amountInr)).toLocaleString('en-IN')}.00`, W - 212, curY + 28, {
        width: 150,
        align: 'right',
      });

    // Transparency / Bank Box with saffron left accent strip (Account Name included cleanly on 2 lines!)
    curY += 80;
    const hasBankLines = Boolean(meta.accountNumber || meta.ifscCode || meta.bankSummary);
    const noteBoxH = hasBankLines ? 74 : 46;
    doc.roundedRect(48, curY, tableW, noteBoxH, 8).fill('#FAF4EA');
    doc.lineWidth(0.9).strokeColor('#E7C266').roundedRect(48, curY, tableW, noteBoxH, 8).stroke();
    doc.roundedRect(50.5, curY + 5, 3.5, noteBoxH - 10, 1.8).fill('#C85518');
    doc.font('Helvetica-Bold').fontSize(7.9).fillColor('#A93F0B').text('TRANSPARENCY & VOLUNTARY NOTE', 64, curY + 9);
    doc
      .font('Helvetica')
      .fontSize(7.5)
      .fillColor('#4B4038')
      .text(
        'All pilgrimage services at Deo Chhath Seva are completely free. This contribution is strictly voluntary and supports public welfare including prasad, clean drinking water, medical camps, and ghat assistance.',
        64,
        curY + 21,
        { width: tableW - 30, lineGap: 1.7 }
      );
    if (meta.accountNumber || meta.ifscCode) {
      doc
        .font('Helvetica-Bold')
        .fontSize(7.6)
        .fillColor('#172347')
        .text(
          `Account Name: ${meta.accountHolder || meta.organizationName}   |   Bank: ${meta.bankName || 'State Bank of India (SBI)'}`,
          64,
          curY + 46,
          { width: tableW - 30 }
        );
      doc
        .font('Helvetica-Bold')
        .fontSize(7.6)
        .fillColor('#172347')
        .text(
          `A/C No.: ${meta.accountNumber || '—'}   |   IFSC: ${meta.ifscCode || '—'}`,
          64,
          curY + 58,
          { width: tableW - 30 }
        );
    } else if (meta.bankSummary) {
      doc
        .font('Helvetica-Bold')
        .fontSize(7.6)
        .fillColor('#172347')
        .text(`Official Bank: ${meta.bankSummary}`, 64, curY + 49, { width: tableW - 30 });
    }

    // Footer: Scannable Verification QR + Notice + Blue Official Seal + Clean Cropped Signature
    // Guaranteed single A4 page with zero overlap!
    const signY = H - 170;
    doc.lineWidth(0.9).strokeColor('#D6C8AD').moveTo(48, signY).lineTo(W - 48, signY).stroke();

    // 1. Far-left: Scannable QR Code (x: 48..106)
    const noticeX = qrBuffer ? 114 : 48;
    const noticeW = qrBuffer ? 168 : 228;
    if (qrBuffer) {
      doc.roundedRect(48, signY + 15, 58, 58, 5).fill('#FFFFFF');
      doc.lineWidth(0.9).strokeColor('#C99A2E').roundedRect(48, signY + 15, 58, 58, 5).stroke();
      try {
        doc.image(qrBuffer, 51, signY + 18, { width: 52, height: 52 });
      } catch (err) {
        console.warn('[PDF Receipt] QR embed failed:', err);
      }
      doc.font('Helvetica-Bold').fontSize(5.7).fillColor('#172347').text('SCAN TO VERIFY', 46, signY + 77, {
        width: 62,
        align: 'center',
      });
    }

    // 2. Middle-left: Verification Notice
    doc
      .font('Helvetica-Bold')
      .fontSize(7.5)
      .fillColor('#172347')
      .text('OFFICIAL VERIFICATION NOTICE', noticeX, signY + 15, { width: noticeW });
    doc
      .font('Helvetica')
      .fontSize(6.95)
      .fillColor('#57534E')
      .text(
        `Verified voluntary / CSR contribution to\n${meta.organizationName}\n${meta.cinNumber ? `CIN: ${meta.cinNumber}\n` : ''}Ref ID: ${record.referenceCode}\nseva.nextgendevbhoomi.org\nnextgendevbhoomi.org\n12A, 80G & CSR as per IT Act & CSR rules.`,
        noticeX,
        signY + 28,
        { width: noticeW, lineGap: 1.9 }
      );

    // 3. Center-right: Official corrected royal blue rubber stamp (x: 296..380)
    if (existsSync(sealPath)) {
      try {
        doc.save();
        doc.opacity(0.94);
        doc.image(sealPath, 296, signY + 14, { width: 84, height: 84 });
        doc.restore();
      } catch (err) {
        console.warn('[PDF Receipt] seal render failed:', err);
      }
    }

    // 4. Far-right: Clean cropped royal blue signature (NO duplicate text inside PNG!)
    if (existsSync(signaturePath)) {
      try {
        doc.image(signaturePath, 398, signY + 10, {
          fit: [148, 52],
          align: 'center',
          valign: 'bottom',
        });
      } catch (err) {
        console.warn('[PDF Receipt] signature render failed:', err);
      }
    }
    doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#172347').text(meta.signatoryName, 398, signY + 67, {
      width: 148,
      align: 'center',
    });
    doc.font('Helvetica-Bold').fontSize(7.4).fillColor('#A93F0B').text(`${meta.signatoryTitle} & Authorized Signatory`, 392, signY + 80, {
      width: 160,
      align: 'center',
    });
    doc.font('Helvetica').fontSize(6.5).fillColor('#57534E').text(meta.organizationName, 392, signY + 92, {
      width: 160,
      align: 'center',
    });

    // Bottom thin accent footer bar
    doc.rect(32, H - 56, W - 64, 24).fill('#171D38');
    doc
      .font('Helvetica-Bold')
      .fontSize(7.2)
      .fillColor('#F3DC9B')
      .text(
        `THANK YOU FOR YOUR SEVA  •  CIN: ${meta.cinNumber || '—'}  •  nextgendevbhoomi.org  •  Deo, Aurangabad, Bihar`,
        48,
        H - 48,
        {
          width: W - 96,
          align: 'center',
        }
      );

    doc.end();
  });
}

export interface SendReceiptResult {
  sent: boolean;
  reason?: string;
}

/**
 * Generates the verified 1-page PDF receipt and emails it directly to the donor.
 * Never throws — payment verification always remains safe even if SMTP is temporarily unavailable.
 */
export async function sendDonationReceiptEmail(record: DonationRecord): Promise<SendReceiptResult> {
  const recipient = (record.email || '').trim();
  if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
    return { sent: false, reason: 'No valid donor email address on record.' };
  }

  const smtp = getSmtpConfig();
  if (!smtp.enabled) {
    console.warn('[Donation Email Notice]: SMTP is not configured; skipped receipt email for', record.referenceCode);
    return { sent: false, reason: 'SMTP is not configured on the server.' };
  }

  try {
    const meta = await resolveDonationPdfMeta();
    const pdfBuffer = await generateDonationReceiptPdf(record, meta);

    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: {
        user: smtp.user,
        pass: smtp.pass,
      },
    });

    const amountText = `₹${Math.round(Number(record.amountInr)).toLocaleString('en-IN')}`;
    const purposeEn = PURPOSE_LABELS_EN[record.purpose] || record.purpose;
    const purposeHi = PURPOSE_LABELS_HI[record.purpose] || record.purpose;
    const safeName = escapeHtml(record.donorName);
    const safeRef = escapeHtml(record.referenceCode);
    const safeMode = escapeHtml(record.paymentMode);
    const safeUtr = escapeHtml(record.utrReference || '—');
    const safeOrg = escapeHtml(meta.organizationName);
    const safeCin = escapeHtml(meta.cinNumber || '');
    const safeAddr = escapeHtml(meta.registeredAddress || '');
    const safeSignatory = escapeHtml(meta.signatoryName);
    const safeSignTitle = escapeHtml(meta.signatoryTitle);
    const trustSummary = [
      meta.reg12aNumber ? `12A: ${escapeHtml(meta.reg12aNumber)}` : '12A Approved',
      meta.reg80gNumber ? `80G: ${escapeHtml(meta.reg80gNumber)}` : '80G Eligible',
      meta.acceptsCsr
        ? meta.csrRegNumber
          ? `CSR-1: ${escapeHtml(meta.csrRegNumber)}`
          : 'CSR Funding Accepted'
        : '',
    ].filter(Boolean).join(' • ');

    const htmlBody = `
      <div style="font-family:'Segoe UI',Arial,sans-serif;background:#faf4ea;padding:24px;color:#1e1916;">
        <div style="max-width:580px;margin:0 auto;background:#fffdf9;border:2px solid #c99a2e;border-radius:16px;overflow:hidden;">
          <div style="background:#171d38;color:#fff;padding:22px 24px;text-align:center;border-bottom:3px solid #e7c266;">
            <img src="https://seva.nextgendevbhoomi.org/branding/deo-chhath-seva-logo.png" alt="DEO CHHATH SEVA" width="66" height="66" style="display:block;margin:0 auto 10px;border-radius:14px;background:#fff;padding:3px;border:2px solid #e7c266;object-fit:contain;" />
            <p style="margin:0;font-size:12px;letter-spacing:1.4px;color:#f3dc9b;font-weight:800;">${safeOrg}</p>
            <h1 style="margin:4px 0 3px;font-size:20px;color:#fff;">DEO CHHATH SEVA</h1>
            <p style="margin:0;font-size:11.5px;color:#fde68a;">Building a Resilient Future • रास्ता भी • सहायता भी • सेवा भी</p>
            ${safeCin ? `<p style="margin:6px 0 0;font-size:10.5px;color:#cbd5e1;font-family:monospace;">CIN: ${safeCin}</p>` : ''}
          </div>
          <div style="background:#fef9ec;border-bottom:1px solid #e7c266;padding:8px 16px;text-align:center;font-size:11px;font-weight:700;color:#172347;">
            ${trustSummary}
          </div>
          <div style="padding:24px;">
            <p style="margin:0 0 10px;font-size:15px;"><strong>नमस्ते ${safeName} जी,</strong></p>
            <p style="margin:0 0 16px;font-size:13.5px;line-height:1.6;color:#4b4038;">
              देव छठ महापर्व की निःशुल्क जनसेवा में आपके पावन सहयोग के लिए हार्दिक धन्यवाद।
              आपका <strong>${amountText}</strong> का भुगतान सफलतापूर्वक <strong>सत्यापित (VERIFIED)</strong> हो गया है।
              आधिकारिक मोहर और हस्ताक्षर युक्त आपकी <strong>1-पेज PDF रसीद</strong> इस ईमेल के साथ संलग्न (attached) है।
            </p>
            <table style="width:100%;border-collapse:collapse;font-size:13px;background:#faf4ea;border:1px solid #e7c266;border-radius:10px;margin-bottom:16px;">
              <tr><td style="padding:8px 12px;font-weight:700;color:#57534e;border-bottom:1px solid #eadcc0;">Reference No.</td><td style="padding:8px 12px;font-family:monospace;font-weight:700;border-bottom:1px solid #eadcc0;">${safeRef}</td></tr>
              <tr><td style="padding:8px 12px;font-weight:700;color:#57534e;border-bottom:1px solid #eadcc0;">Amount</td><td style="padding:8px 12px;font-weight:800;color:#065f46;border-bottom:1px solid #eadcc0;">${amountText}</td></tr>
              <tr><td style="padding:8px 12px;font-weight:700;color:#57534e;border-bottom:1px solid #eadcc0;">Purpose</td><td style="padding:8px 12px;border-bottom:1px solid #eadcc0;">${escapeHtml(purposeEn)} (${escapeHtml(purposeHi)})</td></tr>
              <tr><td style="padding:8px 12px;font-weight:700;color:#57534e;border-bottom:1px solid #eadcc0;">Payment Mode</td><td style="padding:8px 12px;border-bottom:1px solid #eadcc0;">${safeMode}</td></tr>
              <tr><td style="padding:8px 12px;font-weight:700;color:#57534e;">Payment / UTR ID</td><td style="padding:8px 12px;font-family:monospace;">${safeUtr}</td></tr>
            </table>
            <p style="margin:0 0 12px;font-size:11.5px;line-height:1.5;color:#57534E;">
              <strong>Authorized Signatory:</strong> ${safeSignatory}, ${safeSignTitle}<br/>
              ${safeAddr ? `<strong>Address:</strong> ${safeAddr}<br/>` : ''}
              <strong>Official Website:</strong> <a href="https://nextgendevbhoomi.org" style="color:#172347;font-weight:700;">nextgendevbhoomi.org</a> • <strong>Seva Portal:</strong> <a href="https://seva.nextgendevbhoomi.org" style="color:#c85518;font-weight:700;">seva.nextgendevbhoomi.org</a>
            </p>
            <p style="margin:0;font-size:12px;line-height:1.55;color:#786b61;">
              जय छठी मइया! किसी भी सहायता या CSR सहयोग के लिए इस ईमेल पर उत्तर दें।
            </p>
          </div>
          <div style="background:#171d38;color:#f3dc9b;padding:10px 16px;text-align:center;font-size:10.5px;">
            © ${new Date().getFullYear()} ${safeOrg}${safeCin ? ` • CIN: ${safeCin}` : ''} • nextgendevbhoomi.org • Deo, Aurangabad, Bihar
          </div>
        </div>
      </div>
    `;

    const textBody = [
      `Namaste ${record.donorName},`,
      '',
      `Thank you for your generous seva contribution of ${amountText} to DEO CHHATH SEVA (${meta.organizationName}).`,
      'Your payment has been VERIFIED and your official signed & stamped 1-page PDF receipt is attached to this email.',
      '',
      `Reference No.: ${record.referenceCode}`,
      `Amount: ${amountText}`,
      `Purpose: ${purposeEn}`,
      `Payment Mode: ${record.paymentMode}`,
      `Payment / UTR ID: ${record.utrReference || '—'}`,
      meta.cinNumber ? `CIN: ${meta.cinNumber}` : '',
      `Eligibility: ${trustSummary.replace(/&amp;/g, '&')}`,
      `Authorized Signatory: ${meta.signatoryName}, ${meta.signatoryTitle}`,
      meta.registeredAddress ? `Address: ${meta.registeredAddress}` : '',
      'Official Website: https://nextgendevbhoomi.org',
      'Seva Portal: https://seva.nextgendevbhoomi.org',
      '',
      'Jai Chhathi Maiya!',
    ]
      .filter(Boolean)
      .join('\n');

    // Attach ONLY the PDF receipt — no extra inline PNG attachment thumbnails in Gmail!
    const attachments: SendMailOptions['attachments'] = [
      {
        filename: `Receipt-${record.referenceCode}.pdf`,
        content: pdfBuffer,
        contentType: 'application/pdf',
      },
    ];

    // Keep subject/headers clean & transactional so emails land in Primary Inbox (not Spam)
    await transporter.sendMail({
      from: smtp.from,
      replyTo: meta.contactEmail || smtp.user,
      to: recipient,
      subject: `Donation Receipt ${record.referenceCode} - ${meta.organizationName}`,
      text: textBody,
      html: htmlBody,
      headers: {
        'X-Priority': '3',
        'Auto-Submitted': 'auto-generated',
        'X-Entity-Ref-ID': record.referenceCode,
      },
      attachments,
    });

    return { sent: true };
  } catch (error) {
    console.error('[Donation Email Error]:', error instanceof Error ? error.message : error);
    return {
      sent: false,
      reason: error instanceof Error ? error.message : 'SMTP delivery failed.',
    };
  }
}
