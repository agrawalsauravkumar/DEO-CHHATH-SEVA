/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface DonationReceiptData {
  referenceCode: string;
  donorName: string;
  phone: string;
  email?: string;
  city?: string;
  pan?: string;
  amountInr: number;
  purposeLabelHi: string;
  purposeLabelEn: string;
  paymentMode: string;
  paymentId?: string;
  utrReference?: string;
  message?: string;
  status: 'PENDING_VERIFICATION' | 'VERIFIED' | string;
  createdAt: string;
  organizationName?: string;
  contactEmail?: string;
  contactPhone?: string;
  bankAccountSummary?: string;
  noteHi?: string;
  noteEn?: string;
  reg80gNumber?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = [
  '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety',
];

function twoDigitsToWords(n: number): string {
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o ? `${TENS[t]} ${ONES[o]}` : TENS[t];
}

function threeDigitsToWords(n: number): string {
  const h = Math.floor(n / 100);
  const rem = n % 100;
  const parts: string[] = [];
  if (h) parts.push(`${ONES[h]} Hundred`);
  if (rem) parts.push(twoDigitsToWords(rem));
  return parts.join(' ');
}

/** Converts an integer INR amount into official Indian English words. */
export function amountToIndianWords(amount: number): string {
  const n = Math.floor(Math.abs(amount));
  if (!Number.isFinite(n) || n === 0) return 'Rupees Zero Only';
  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const rest = n % 1000;

  const parts: string[] = [];
  if (crore) parts.push(`${threeDigitsToWords(crore)} Crore`);
  if (lakh) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (rest) parts.push(threeDigitsToWords(rest));
  return `Rupees ${parts.join(' ')} Only`;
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
    return date.toLocaleString('en-IN');
  }
}

export function buildDonationReceiptHtml(data: DonationReceiptData): string {
  const isVerified = data.status === 'VERIFIED' || data.status === 'RECEIPT_SENT';
  const orgName = escapeHtml(data.organizationName || 'NEXTGEN DEVBHOOMI FOUNDATION');
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://seva.nextgendevbhoomi.org';
  const logoUrl = `${origin}/branding/deo-chhath-seva-logo-opt.jpg`;
  const contactEmail = escapeHtml(data.contactEmail || 'nextgendevbhoomi@gmail.com');
  const contactPhone = data.contactPhone ? escapeHtml(data.contactPhone) : '';
  const refCode = escapeHtml(data.referenceCode);
  const formattedDate = escapeHtml(formatIstDateTime(data.createdAt));
  const amountFormatted = `₹ ${Math.round(data.amountInr).toLocaleString('en-IN')}.00`;
  const amountWords = escapeHtml(amountToIndianWords(data.amountInr));
  const paymentRef = escapeHtml(data.paymentId || data.utrReference || '—');
  const paymentMode = escapeHtml(data.paymentMode);
  const donorName = escapeHtml(data.donorName || '—');
  const phone = escapeHtml(data.phone || '—');
  const email = data.email ? escapeHtml(data.email) : '—';
  const city = data.city ? escapeHtml(data.city) : '—';
  const pan = data.pan ? escapeHtml(data.pan.toUpperCase()) : '';
  const reg80gNumber = data.reg80gNumber ? escapeHtml(data.reg80gNumber.trim().toUpperCase()) : '';
  const purposeText = `${escapeHtml(data.purposeLabelEn)} (${escapeHtml(data.purposeLabelHi)})`;
  const noteLine = escapeHtml(
    data.noteEn ||
      'All pilgrimage services are completely free. This contribution is strictly voluntary for public welfare during Deo Chhath Mahaparv.'
  );
  const noteLineHi = escapeHtml(
    data.noteHi ||
      'सभी तीर्थ सेवाएँ पूर्णतः निःशुल्क हैं। यह सेवा सहयोग देव छठ महापर्व जनसेवा हेतु पूर्णतः स्वैच्छिक है।'
  );

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Receipt-${refCode} | DEO CHHATH SEVA</title>
<style>
  @page {
    size: A4 portrait;
    margin: 0;
  }
  * {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  html, body {
    margin: 0;
    padding: 0;
    background: #FFFFFF;
    color: #1B1E2E;
    font-family: 'Segoe UI', 'Noto Sans Devanagari', system-ui, -apple-system, sans-serif;
  }
  .sheet {
    width: 210mm;
    height: 296mm;
    max-height: 296mm;
    margin: 0 auto;
    padding: 9mm;
    background: #FFFFFF;
    position: relative;
    overflow: hidden;
    page-break-after: avoid;
    page-break-inside: avoid;
  }
  .outer-frame {
    height: 100%;
    border: 2.5px solid #172347;
    padding: 4px;
    border-radius: 6px;
    background: #FFFDF8;
    position: relative;
  }
  .inner-frame {
    height: 100%;
    border: 1.5px solid #C89328;
    border-radius: 3px;
    padding: 10mm 11mm 9mm;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    position: relative;
    overflow: hidden;
  }
  .watermark {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
    opacity: 0.045;
    z-index: 0;
  }
  .watermark svg {
    width: 118mm;
    height: 118mm;
  }
  .corner {
    position: absolute;
    width: 18px;
    height: 18px;
    border-color: #B45309;
    border-style: solid;
    z-index: 2;
  }
  .c-tl { top: 4px; left: 4px; border-width: 3px 0 0 3px; }
  .c-tr { top: 4px; right: 4px; border-width: 3px 3px 0 0; }
  .c-bl { bottom: 4px; left: 4px; border-width: 0 0 3px 3px; }
  .c-br { bottom: 4px; right: 4px; border-width: 0 3px 3px 0; }
  .content { position: relative; z-index: 1; }

  /* Header */
  .top-mantra {
    text-align: center;
    font-size: 9.5pt;
    font-weight: 700;
    color: #B44B0E;
    letter-spacing: 0.4px;
    margin-bottom: 5mm;
  }
  .header-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding-bottom: 5mm;
    border-bottom: 2px solid #172347;
  }
  .brand-left {
    display: flex;
    align-items: center;
    gap: 13px;
  }
  .logo-box {
    width: 66px;
    height: 66px;
    border-radius: 12px;
    background: #FFFFFF;
    border: 1.5px solid #D4A13A;
    padding: 3px;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .logo-box img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    border-radius: 8px;
  }
  .org-name {
    font-size: 15pt;
    font-weight: 800;
    color: #172347;
    letter-spacing: 0.3px;
    margin: 0;
    line-height: 1.15;
  }
  .app-sub {
    font-size: 10.5pt;
    font-weight: 700;
    color: #C85518;
    margin: 2px 0 0;
  }
  .org-loc {
    font-size: 8.5pt;
    color: #57534E;
    margin: 2px 0 0;
  }
  .status-badge {
    text-align: right;
    flex-shrink: 0;
  }
  .pill {
    display: inline-block;
    padding: 5px 12px;
    border-radius: 999px;
    font-size: 8.5pt;
    font-weight: 800;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    border: 1.5px solid ${isVerified ? '#15803D' : '#B45309'};
    background: ${isVerified ? '#DCFCE7' : '#FEF3C7'};
    color: ${isVerified ? '#14532D' : '#78350F'};
  }
  .receipt-title-wrap {
    margin: 5.5mm 0 4.5mm;
    background: linear-gradient(90deg, #172347 0%, #24366B 55%, #172347 100%);
    color: #FFFDF8;
    padding: 7px 14px;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 2.5px solid #DFA428;
  }
  .receipt-title-en {
    font-size: 11pt;
    font-weight: 800;
    letter-spacing: 1px;
    text-transform: uppercase;
  }
  .receipt-title-hi {
    font-size: 10pt;
    font-weight: 700;
    color: #FDE68A;
  }

  /* Meta grid */
  .meta-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
    margin-bottom: 5.5mm;
  }
  .meta-cell {
    background: #FFFFFF;
    border: 1px solid #E5D5B2;
    border-radius: 6px;
    padding: 7px 9px;
  }
  .meta-label {
    font-size: 7pt;
    font-weight: 700;
    color: #78716C;
    text-transform: uppercase;
    letter-spacing: 0.4px;
  }
  .meta-val {
    font-size: 9pt;
    font-weight: 800;
    color: #172347;
    margin-top: 2px;
    word-break: break-all;
  }

  /* Donor Table */
  .section-head {
    font-size: 8.5pt;
    font-weight: 800;
    color: #C85518;
    text-transform: uppercase;
    letter-spacing: 0.6px;
    margin: 0 0 6px;
  }
  table.details {
    width: 100%;
    border-collapse: collapse;
    background: #FFFFFF;
    border: 1px solid #DFC896;
    border-radius: 6px;
    overflow: hidden;
    margin-bottom: 6mm;
  }
  table.details td {
    padding: 8px 12px;
    font-size: 9.5pt;
    border-bottom: 1px solid #F1E6CE;
    vertical-align: top;
  }
  table.details tr:last-child td {
    border-bottom: none;
  }
  table.details td.lbl {
    width: 34%;
    font-weight: 700;
    color: #57534E;
    background: #FAF4E6;
    border-right: 1px solid #F1E6CE;
  }
  table.details td.val {
    font-weight: 700;
    color: #1C1917;
  }

  /* Amount Highlight Box */
  .amount-box {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    background: linear-gradient(135deg, #FFF7E0 0%, #FFFFFF 100%);
    border: 2px solid #D49B2A;
    border-radius: 8px;
    padding: 12px 16px;
    margin-bottom: 6mm;
  }
  .amount-words-label {
    font-size: 7.5pt;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: #9A3412;
  }
  .amount-words {
    font-size: 10.5pt;
    font-weight: 700;
    color: #172347;
    margin-top: 3px;
  }
  .amount-num-wrap {
    text-align: right;
    flex-shrink: 0;
    background: #172347;
    color: #FDE68A;
    padding: 9px 16px;
    border-radius: 7px;
    border: 1.5px solid #DFA428;
  }
  .amount-num-lbl {
    font-size: 7pt;
    text-transform: uppercase;
    letter-spacing: 0.6px;
    color: #E7E5E4;
  }
  .amount-num {
    font-size: 18pt;
    font-weight: 800;
    line-height: 1.15;
    margin-top: 1px;
  }

  /* Gratitude + Note */
  .note-box {
    background: #F9F5EB;
    border-left: 3.5px solid #C85518;
    border-radius: 4px;
    padding: 9px 12px;
    font-size: 8.3pt;
    color: #44403C;
    line-height: 1.48;
  }
  .note-box p { margin: 0 0 3px; }
  .note-box p:last-child { margin-bottom: 0; }

  /* Signatures & Seal */
  .footer-area {
    position: relative;
    z-index: 1;
    margin-top: 6mm;
  }
  .sig-row {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16px;
    padding-bottom: 4mm;
    border-bottom: 1.5px dashed #D6C39A;
  }
  .stamp-circle {
    width: 96px;
    height: 96px;
    border-radius: 999px;
    border: 2.5px double ${isVerified ? '#15803D' : '#B45309'};
    color: ${isVerified ? '#15803D' : '#B45309'};
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 6px;
    transform: rotate(-8deg);
    background: rgba(255,255,255,0.85);
  }
  .stamp-top { font-size: 6.5pt; font-weight: 800; letter-spacing: 0.4px; }
  .stamp-main { font-size: 9pt; font-weight: 900; margin: 2px 0; }
  .stamp-sub { font-size: 6pt; font-weight: 700; }
  .sig-right {
    text-align: right;
  }
  .sig-line {
    width: 170px;
    border-bottom: 1.5px solid #172347;
    margin: 0 0 5px auto;
  }
  .sig-title {
    font-size: 9pt;
    font-weight: 800;
    color: #172347;
  }
  .sig-sub {
    font-size: 7.5pt;
    color: #57534E;
  }
  .bottom-meta {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 7.5pt;
    color: #78716C;
    margin-top: 3mm;
  }
  .bottom-meta strong { color: #172347; }
</style>
</head>
<body>
  <div class="sheet">
    <div class="outer-frame">
      <div class="inner-frame">
        <span class="corner c-tl"></span>
        <span class="corner c-tr"></span>
        <span class="corner c-bl"></span>
        <span class="corner c-br"></span>

        <div class="watermark" aria-hidden="true">
          <svg viewBox="0 0 200 200" fill="none">
            <circle cx="100" cy="100" r="52" stroke="#C89328" stroke-width="4" />
            <circle cx="100" cy="100" r="34" stroke="#172347" stroke-width="2" />
            <g stroke="#C85518" stroke-width="3">
              <line x1="100" y1="8" x2="100" y2="34" />
              <line x1="100" y1="166" x2="100" y2="192" />
              <line x1="8" y1="100" x2="34" y2="100" />
              <line x1="166" y1="100" x2="192" y2="100" />
              <line x1="35" y1="35" x2="53" y2="53" />
              <line x1="147" y1="147" x2="165" y2="165" />
              <line x1="165" y1="35" x2="147" y2="53" />
              <line x1="53" y1="147" x2="35" y2="165" />
            </g>
          </svg>
        </div>

        <div class="content">
          <div class="top-mantra">॥ ॐ सूर्याय नमः • जय छठी मइया • रास्ता भी • सहायता भी • सेवा भी ॥</div>

          <div class="header-row">
            <div class="brand-left">
              <div class="logo-box">
                <img src="${logoUrl}" alt="DEO CHHATH SEVA" />
              </div>
              <div>
                <h1 class="org-name">${orgName}</h1>
                <p class="app-sub">DEO CHHATH SEVA — Devotee Welfare Initiative</p>
                <p class="org-loc">Deo Surya Mandir Dham, Aurangabad, Bihar, India • ${contactEmail}${contactPhone ? ` • ${contactPhone}` : ''}</p>
                ${reg80gNumber ? `<p class="org-loc" style="font-weight:700;color:#172347;">80G Reg. No.: ${reg80gNumber}</p>` : ''}
              </div>
            </div>
            <div class="status-badge">
              <span class="pill">${isVerified ? '✓ VERIFIED' : 'PENDING VERIFICATION'}</span>
            </div>
          </div>

          <div class="receipt-title-wrap">
            <span class="receipt-title-en">Official Seva Contribution Receipt</span>
            <span class="receipt-title-hi">आधिकारिक सेवा सहयोग रसीद</span>
          </div>

          <div class="meta-grid">
            <div class="meta-cell">
              <div class="meta-label">Receipt / Ref No.</div>
              <div class="meta-val">${refCode}</div>
            </div>
            <div class="meta-cell">
              <div class="meta-label">Date &amp; Time</div>
              <div class="meta-val">${formattedDate}</div>
            </div>
            <div class="meta-cell">
              <div class="meta-label">Payment Mode</div>
              <div class="meta-val">${paymentMode}</div>
            </div>
            <div class="meta-cell">
              <div class="meta-label">Payment / UTR ID</div>
              <div class="meta-val">${paymentRef}</div>
            </div>
          </div>

          <p class="section-head">Donor &amp; Seva Details • दाता एवं सेवा विवरण</p>
          <table class="details">
            <tr><td class="lbl">Donor Name / दाता का नाम</td><td class="val">${donorName}</td></tr>
            <tr><td class="lbl">Mobile Number / मोबाइल नंबर</td><td class="val">+91 ${phone}</td></tr>
            <tr><td class="lbl">Email Address / ईमेल पता</td><td class="val">${email}</td></tr>
            <tr><td class="lbl">City / Village / नगर या ग्राम</td><td class="val">${city}</td></tr>
            ${pan ? `<tr><td class="lbl">PAN Number / पैन संख्या</td><td class="val" style="font-family:monospace;">${pan}</td></tr>` : ''}
            <tr><td class="lbl">Seva Purpose / सेवा उद्देश्य</td><td class="val">${purposeText}</td></tr>
            ${data.message ? `<tr><td class="lbl">Sankalp / Note / संदेश</td><td class="val" style="font-style:italic;font-weight:600;">“${escapeHtml(data.message)}”</td></tr>` : ''}
          </table>

          <div class="amount-box">
            <div>
              <div class="amount-words-label">Received with Gratitude (In Words)</div>
              <div class="amount-words">${amountWords}</div>
            </div>
            <div class="amount-num-wrap">
              <div class="amount-num-lbl">Contribution Amount</div>
              <div class="amount-num">${amountFormatted}</div>
            </div>
          </div>

          <div class="note-box">
            <p><strong>Thank you for your heartfelt service! / आपकी निःस्वार्थ सेवा हेतु हार्दिक आभार!</strong></p>
            <p>${noteLine}</p>
            <p>${noteLineHi}</p>
            ${data.bankAccountSummary ? `<p style="margin-top:4px;font-size:7.6pt;color:#57534E;"><strong>Official Bank:</strong> ${escapeHtml(data.bankAccountSummary)}</p>` : ''}
          </div>
        </div>

        <div class="footer-area">
          <div class="sig-row">
            <div class="stamp-circle">
              <span class="stamp-top">DEO CHHATH SEVA</span>
              <span class="stamp-main">${isVerified ? 'VERIFIED' : 'RECEIVED'}</span>
              <span class="stamp-sub">${isVerified ? 'DIGITAL SEAL' : 'AWAITING CHECK'}</span>
            </div>
            <div class="sig-right">
              <div class="sig-line"></div>
              <div class="sig-title">Authorized Signatory</div>
              <div class="sig-sub">${orgName}</div>
              <div class="sig-sub">Computer-generated official acknowledgement</div>
            </div>
          </div>

          <div class="bottom-meta">
            <span>Portal: <strong>https://seva.nextgendevbhoomi.org/</strong></span>
            <span>Verify via Ref ID: <strong>${refCode}</strong></span>
            <span>Page <strong>1 of 1</strong></span>
          </div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Opens a clean isolated single-page A4 print/Save-as-PDF preview
 * with zero app chrome, zero floating buttons, and crisp heritage colors.
 */
export function printDonationReceipt(data: DonationReceiptData): void {
  if (typeof document === 'undefined') return;
  const html = buildDonationReceiptHtml(data);

  // Use a hidden iframe so popup blockers never interfere and the live app stays untouched.
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';
  document.body.appendChild(iframe);

  const cleanup = () => {
    window.setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }, 1500);
  };

  try {
    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc || !iframe.contentWindow) {
      cleanup();
      window.print();
      return;
    }

    doc.open();
    doc.write(html);
    doc.close();

    const triggerPrint = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        window.print();
      } finally {
        cleanup();
      }
    };

    // Wait briefly for the logo image inside the iframe to decode before printing.
    const img = doc.querySelector('img');
    if (img && !img.complete) {
      let printed = false;
      const done = () => {
        if (printed) return;
        printed = true;
        triggerPrint();
      };
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
      window.setTimeout(done, 1200);
    } else {
      window.setTimeout(triggerPrint, 250);
    }
  } catch {
    cleanup();
    window.print();
  }
}
