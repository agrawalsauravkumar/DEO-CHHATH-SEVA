/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { existsSync } from 'node:fs';
import path from 'node:path';
import nodemailer from 'nodemailer';
import PDFDocument from 'pdfkit';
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

export interface DonationPdfMeta {
  organizationName: string;
  contactEmail: string;
  contactPhone: string;
  reg80gNumber: string;
  bankSummary: string;
}

async function resolveDonationPdfMeta(): Promise<DonationPdfMeta> {
  const stored = await repository.getFestivalConfig().catch(() => null);
  const d = stored?.donation;
  const bankName = (d?.bankName || DEFAULT_DONATION_CONFIG.bankName).trim();
  const accNo = (d?.accountNumber || DEFAULT_DONATION_CONFIG.accountNumber).trim();
  const ifsc = (d?.ifscCode || DEFAULT_DONATION_CONFIG.ifscCode).trim();
  const bankSummary =
    accNo || ifsc
      ? `${bankName}  |  A/C: ${accNo || '-'}  |  IFSC: ${ifsc || '-'}`
      : '';

  return {
    organizationName: (d?.payeeName || DEFAULT_DONATION_CONFIG.payeeName).trim(),
    contactEmail: (d?.contactEmail || DEFAULT_DONATION_CONFIG.contactEmail).trim(),
    contactPhone: (d?.contactPhone || '').trim(),
    reg80gNumber: (d?.reg80gNumber || '').trim().toUpperCase(),
    bankSummary,
  };
}

/**
 * Generates a crisp, single-page A4 heritage donation receipt PDF Buffer using PDFKit.
 */
export function generateDonationReceiptPdf(
  record: DonationRecord,
  meta: DonationPdfMeta
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 0,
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

    // Decorative corner accents
    doc.lineWidth(2.6).strokeColor('#B45309');
    const corners: Array<[number, number, number, number]> = [
      [34, 34, 1, 1],
      [W - 34, 34, -1, 1],
      [34, H - 34, 1, -1],
      [W - 34, H - 34, -1, -1],
    ];
    for (const [cx, cy, dx, dy] of corners) {
      doc.moveTo(cx, cy + dy * 18).lineTo(cx, cy).lineTo(cx + dx * 18, cy).stroke();
    }

    // Header navy banner
    doc.rect(32, 32, W - 64, 114).fill('#171D38');
    doc.rect(32, 143, W - 64, 3.5).fill('#E7C266');

    // Top mantra line
    doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .fillColor('#F3DC9B')
      .text('OM SURYAYA NAMAH  •  JAI CHHATHI MAIYA  •  NAVIGATION • ASSISTANCE • SERVICE', 48, 44, {
        width: W - 96,
        align: 'center',
      });

    // Logo inside soft rounded white pad
    const logoPath = path.resolve(process.cwd(), 'public', 'branding', 'deo-chhath-seva-icon-192.png');
    if (existsSync(logoPath)) {
      doc.roundedRect(52, 66, 62, 62, 10).fill('#FFFFFF');
      doc.lineWidth(1.5).strokeColor('#F3DC9B').roundedRect(52, 66, 62, 62, 10).stroke();
      try {
        doc.image(logoPath, 57, 71, { width: 52, height: 52, fit: [52, 52], align: 'center', valign: 'center' });
      } catch {
        // Skip logo if image load fails unexpectedly
      }
    }

    // Org title & contact info
    const textX = existsSync(logoPath) ? 128 : 54;
    const textW = W - textX - 150;
    doc.font('Helvetica-Bold').fontSize(15).fillColor('#FFFFFF').text(meta.organizationName, textX, 68, { width: textW });
    doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#FDE68A').text('DEO CHHATH SEVA — Devotee Welfare Initiative', textX, 89, { width: textW });
    doc.font('Helvetica').fontSize(8).fillColor('#E2E8F0').text(
      `Deo Surya Mandir Dham, Aurangabad, Bihar, India\n${meta.contactEmail}${meta.contactPhone ? `  •  ${meta.contactPhone}` : ''}`,
      textX,
      104,
      { width: textW, lineGap: 2 }
    );
    if (meta.reg80gNumber) {
      doc.font('Helvetica-Bold').fontSize(8).fillColor('#F3DC9B').text(`80G Reg. No.: ${meta.reg80gNumber}`, textX, 128, { width: textW });
    }

    // Verified pill badge
    const isVerified = record.status === 'VERIFIED' || record.status === 'RECEIPT_SENT';
    doc.roundedRect(W - 146, 80, 96, 26, 13).fill(isVerified ? '#065F46' : '#92400E');
    doc.lineWidth(1).strokeColor(isVerified ? '#6EE7B7' : '#FCD34D').roundedRect(W - 146, 80, 96, 26, 13).stroke();
    doc
      .font('Helvetica-Bold')
      .fontSize(8.2)
      .fillColor('#FFFFFF')
      .text(isVerified ? 'VERIFIED RECEIPT' : 'PENDING REVIEW', W - 146, 89, {
        width: 96,
        align: 'center',
      });

    // Receipt heading bar
    doc.font('Helvetica-Bold').fontSize(14).fillColor('#172347').text('OFFICIAL SEVA CONTRIBUTION RECEIPT', 48, 170, {
      width: W - 96,
      align: 'center',
    });
    doc.lineWidth(1).strokeColor('#C99A2E').moveTo(190, 190).lineTo(W - 190, 190).stroke();

    // Metadata 2x2 Grid
    const metaY = 208;
    const cellW = (W - 96 - 12) / 2;
    const metaItems: Array<[string, string, number, number]> = [
      ['RECEIPT / REFERENCE NO.', record.referenceCode, 48, metaY],
      ['DATE & TIME (IST)', formatIstDateTime(record.verifiedAt || record.createdAt), 48 + cellW + 12, metaY],
      ['PAYMENT MODE', record.paymentMode, 48, metaY + 46],
      ['PAYMENT / UTR REFERENCE', record.utrReference || '—', 48 + cellW + 12, metaY + 46],
    ];
    for (const [label, val, x, y] of metaItems) {
      doc.roundedRect(x, y, cellW, 38, 6).fill('#FAF4EA');
      doc.lineWidth(0.8).strokeColor('#E7C266').roundedRect(x, y, cellW, 38, 6).stroke();
      doc.font('Helvetica-Bold').fontSize(7).fillColor('#8B5E2A').text(label, x + 10, y + 7);
      doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#171D38').text(val, x + 10, y + 19, { width: cellW - 20 });
    }

    // Donor Details Section
    let curY = 314;
    doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#C85518').text('DONOR & SEVA DETAILS', 48, curY);
    curY += 16;

    const detailRows: Array<[string, string]> = [
      ['Donor Name', record.donorName],
      ['Mobile Number', `+91 ${record.phone}`],
      ['Email Address', record.email || '—'],
      ['City / Village', record.city || '—'],
      ['Seva Purpose', PURPOSE_LABELS_EN[record.purpose] || record.purpose],
    ];
    if (record.pan) {
      detailRows.push(['PAN Number', record.pan.toUpperCase()]);
    }
    if (record.message) {
      detailRows.push(['Sankalp / Note', record.message]);
    }

    const rowH = 26;
    const tableW = W - 96;
    for (let i = 0; i < detailRows.length; i++) {
      const [lbl, val] = detailRows[i];
      doc.rect(48, curY, tableW, rowH).fill(i % 2 === 0 ? '#FFFFFF' : '#FAF7F0');
      doc.lineWidth(0.5).strokeColor('#E5DEC9').rect(48, curY, tableW, rowH).stroke();
      doc.font('Helvetica-Bold').fontSize(9).fillColor('#57534E').text(lbl, 60, curY + 8, { width: 150 });
      doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#1E1916').text(val, 218, curY + 8, {
        width: tableW - 182,
        ellipsis: true,
      });
      curY += rowH;
    }

    // Grand Amount Box
    curY += 22;
    doc.roundedRect(48, curY, tableW, 74, 10).fill('#171D38');
    doc.lineWidth(1.8).strokeColor('#E7C266').roundedRect(48, curY, tableW, 74, 10).stroke();

    doc.font('Helvetica-Bold').fontSize(7.5).fillColor('#F3DC9B').text('RECEIVED WITH GRATITUDE (IN WORDS)', 66, curY + 16);
    doc
      .font('Helvetica-Bold')
      .fontSize(10.5)
      .fillColor('#FFFFFF')
      .text(amountToIndianWords(Number(record.amountInr)), 66, curY + 30, { width: tableW - 210 });

    doc.font('Helvetica-Bold').fontSize(7.5).fillColor('#FDE68A').text('CONTRIBUTION AMOUNT', W - 212, curY + 15, {
      width: 150,
      align: 'right',
    });
    doc
      .font('Helvetica-Bold')
      .fontSize(20)
      .fillColor('#F3DC9B')
      .text(`INR ${Math.round(Number(record.amountInr)).toLocaleString('en-IN')}.00`, W - 212, curY + 30, {
        width: 150,
        align: 'right',
      });

    // Transparency / Bank Box
    curY += 98;
    doc.roundedRect(48, curY, tableW, meta.bankSummary ? 76 : 52, 8).fill('#FAF4EA');
    doc.lineWidth(0.9).strokeColor('#E7C266').roundedRect(48, curY, tableW, meta.bankSummary ? 76 : 52, 8).stroke();
    doc.font('Helvetica-Bold').fontSize(8.5).fillColor('#A93F0B').text('TRANSPARENCY & VOLUNTARY NOTE', 62, curY + 12);
    doc
      .font('Helvetica')
      .fontSize(8)
      .fillColor('#4B4038')
      .text(
        'All pilgrimage services at Deo Chhath Seva are completely free. This contribution is strictly voluntary and supports public welfare including prasad, clean drinking water, medical camps, and ghat assistance.',
        62,
        curY + 25,
        { width: tableW - 28, lineGap: 2 }
      );
    if (meta.bankSummary) {
      doc
        .font('Helvetica-Bold')
        .fontSize(8)
        .fillColor('#172347')
        .text(`Official Bank: ${meta.bankSummary}`, 62, curY + 56, { width: tableW - 28 });
    }

    // Authorized Verification Footer
    const signY = H - 122;
    doc.lineWidth(0.8).strokeColor('#D6C8AD').moveTo(48, signY).lineTo(W - 48, signY).stroke();

    doc
      .font('Helvetica')
      .fontSize(7.8)
      .fillColor('#57534E')
      .text(
        'This is a computer-generated official receipt from Deo Chhath Seva Portal\n(https://seva.nextgendevbhoomi.org). No physical signature is required.',
        48,
        signY + 14,
        { width: 320, lineGap: 2 }
      );

    doc.font('Helvetica-Bold').fontSize(9).fillColor('#172347').text('Authorized Signatory', W - 210, signY + 14, {
      width: 162,
      align: 'right',
    });
    doc.font('Helvetica').fontSize(8).fillColor('#8B5E2A').text(meta.organizationName, W - 210, signY + 27, {
      width: 162,
      align: 'right',
    });

    // Bottom thin accent footer bar
    doc.rect(32, H - 56, W - 64, 24).fill('#171D38');
    doc
      .font('Helvetica-Bold')
      .fontSize(7.5)
      .fillColor('#F3DC9B')
      .text('THANK YOU FOR YOUR SEVA  •  DEO CHHATH MAHAPARV  •  AURANGABAD, BIHAR', 48, H - 48, {
        width: W - 96,
        align: 'center',
      });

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
    const safe80g = meta.reg80gNumber ? escapeHtml(meta.reg80gNumber) : '';

    const htmlBody = `
      <div style="font-family:'Segoe UI',Arial,sans-serif;background:#faf4ea;padding:24px;color:#1e1916;">
        <div style="max-width:560px;margin:0 auto;background:#fffdf9;border:2px solid #c99a2e;border-radius:16px;overflow:hidden;">
          <div style="background:#171d38;color:#fff;padding:22px 24px;text-align:center;border-bottom:3px solid #e7c266;">
            <p style="margin:0;font-size:11px;letter-spacing:1.6px;color:#f3dc9b;font-weight:700;">${safeOrg}</p>
            <h1 style="margin:6px 0 4px;font-size:22px;color:#fff;">DEO CHHATH SEVA</h1>
            <p style="margin:0;font-size:12px;color:#fde68a;">रास्ता भी • सहायता भी • सेवा भी</p>
          </div>
          <div style="padding:24px;">
            <p style="margin:0 0 10px;font-size:15px;"><strong>नमस्ते ${safeName} जी,</strong></p>
            <p style="margin:0 0 16px;font-size:13.5px;line-height:1.6;color:#4b4038;">
              देव छठ महापर्व की निःशुल्क जनसेवा में आपके पावन सहयोग के लिए हार्दिक धन्यवाद।
              आपका <strong>${amountText}</strong> का भुगतान सफलतापूर्वक <strong>सत्यापित (VERIFIED)</strong> हो गया है।
              आपकी आधिकारिक <strong>1-पेज PDF रसीद</strong> इस ईमेल के साथ संलग्न (attached) है।
            </p>
            <table style="width:100%;border-collapse:collapse;font-size:13px;background:#faf4ea;border:1px solid #e7c266;border-radius:10px;margin-bottom:16px;">
              <tr><td style="padding:8px 12px;font-weight:700;color:#57534e;border-bottom:1px solid #eadcc0;">Reference No.</td><td style="padding:8px 12px;font-family:monospace;font-weight:700;border-bottom:1px solid #eadcc0;">${safeRef}</td></tr>
              <tr><td style="padding:8px 12px;font-weight:700;color:#57534e;border-bottom:1px solid #eadcc0;">Amount</td><td style="padding:8px 12px;font-weight:800;color:#065f46;border-bottom:1px solid #eadcc0;">${amountText}</td></tr>
              <tr><td style="padding:8px 12px;font-weight:700;color:#57534e;border-bottom:1px solid #eadcc0;">Purpose</td><td style="padding:8px 12px;border-bottom:1px solid #eadcc0;">${escapeHtml(purposeEn)} (${escapeHtml(purposeHi)})</td></tr>
              <tr><td style="padding:8px 12px;font-weight:700;color:#57534e;border-bottom:1px solid #eadcc0;">Payment Mode</td><td style="padding:8px 12px;border-bottom:1px solid #eadcc0;">${safeMode}</td></tr>
              <tr><td style="padding:8px 12px;font-weight:700;color:#57534e;">Payment / UTR ID</td><td style="padding:8px 12px;font-family:monospace;">${safeUtr}</td></tr>
            </table>
            ${safe80g ? `<p style="margin:0 0 12px;font-size:12px;color:#172347;"><strong>80G Reg. No.:</strong> ${safe80g} (subject to Income Tax rules)</p>` : ''}
            <p style="margin:0;font-size:12px;line-height:1.55;color:#786b61;">
              जय छठी मइया! किसी भी सहायता या प्रश्न के लिए इस ईमेल पर उत्तर दें या
              <a href="https://seva.nextgendevbhoomi.org" style="color:#c85518;font-weight:700;">seva.nextgendevbhoomi.org</a> पर जाएँ।
            </p>
          </div>
          <div style="background:#171d38;color:#f3dc9b;padding:10px 16px;text-align:center;font-size:11px;">
            © ${new Date().getFullYear()} ${safeOrg} • Deo, Aurangabad, Bihar
          </div>
        </div>
      </div>
    `;

    const textBody = [
      `Namaste ${record.donorName},`,
      '',
      `Thank you for your generous seva contribution of ${amountText} to DEO CHHATH SEVA (${meta.organizationName}).`,
      'Your payment has been VERIFIED and your official 1-page PDF receipt is attached to this email.',
      '',
      `Reference No.: ${record.referenceCode}`,
      `Amount: ${amountText}`,
      `Purpose: ${purposeEn}`,
      `Payment Mode: ${record.paymentMode}`,
      `Payment / UTR ID: ${record.utrReference || '—'}`,
      meta.reg80gNumber ? `80G Reg. No.: ${meta.reg80gNumber}` : '',
      '',
      'Jai Chhathi Maiya!',
      'https://seva.nextgendevbhoomi.org',
    ]
      .filter(Boolean)
      .join('\n');

    await transporter.sendMail({
      from: smtp.from,
      to: recipient,
      subject: `Official Donation Receipt (${record.referenceCode}) - ${amountText} | DEO CHHATH SEVA`,
      text: textBody,
      html: htmlBody,
      attachments: [
        {
          filename: `Receipt-${record.referenceCode}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      ],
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
