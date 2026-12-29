/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface DonationQrPosterData {
  organizationName: string;
  qrImageUrl: string;
  upiId?: string;
  bankName?: string;
  accountHolder?: string;
  accountNumber?: string;
  ifscCode?: string;
  branchName?: string;
  contactEmail?: string;
  contactPhone?: string;
  websiteUrl?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveAssetUrl(pathOrUrl: string): string {
  const trimmed = pathOrUrl.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (typeof window !== 'undefined' && trimmed.startsWith('/')) {
    return `${window.location.origin}${trimmed}`;
  }
  return trimmed;
}

/**
 * Opens a print-ready, single-page A4 heritage QR Standee poster for seva camps & pandals.
 */
export function printDonationQrPoster(data: DonationQrPosterData): void {
  if (typeof window === 'undefined') return;

  const orgName = escapeHtml(data.organizationName || 'NEXTGEN DEVBHOOMI FOUNDATION');
  const qrSrc = escapeHtml(resolveAssetUrl(data.qrImageUrl));
  const logoSrc = escapeHtml(resolveAssetUrl('/branding/deo-chhath-seva-icon-192.png'));
  const upiId = data.upiId ? escapeHtml(data.upiId) : '';
  const bankName = escapeHtml(data.bankName || 'State Bank of India (SBI)');
  const accountHolder = escapeHtml(data.accountHolder || data.organizationName || 'NEXTGEN DEVBHOOMI FOUNDATION');
  const accountNumber = escapeHtml(data.accountNumber || '');
  const ifscCode = escapeHtml(data.ifscCode || '');
  const branchName = escapeHtml(data.branchName || '');
  const contactEmail = escapeHtml(data.contactEmail || 'nextgendevbhoomi@gmail.com');
  const contactPhone = escapeHtml(data.contactPhone || '');
  const websiteUrl = escapeHtml(data.websiteUrl || 'https://seva.nextgendevbhoomi.org');

  const hasBank = Boolean(accountNumber || ifscCode);

  const html = `<!doctype html>
<html lang="hi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Seva QR Standee - ${orgName}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 10mm;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Noto Sans Devanagari', 'Inter', system-ui, -apple-system, sans-serif;
      background: #ece7dc;
      color: #1e1916;
      padding: 18px;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .toolbar {
      max-width: 720px;
      margin: 0 auto 14px;
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }
    .btn {
      border: 1px solid #c99a2e;
      background: #171d38;
      color: #f3dc9b;
      padding: 10px 18px;
      border-radius: 12px;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
    }
    .btn-light {
      background: #ffffff;
      color: #1e1916;
      border-color: #d6c8ad;
    }
    .poster {
      max-width: 720px;
      min-height: 980px;
      margin: 0 auto;
      background: #fffdf9;
      border: 2px solid #c99a2e;
      border-radius: 22px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      box-shadow: 0 20px 60px rgba(23, 29, 56, 0.18);
    }
    .top-bar {
      height: 8px;
      background: linear-gradient(90deg, #c85518 0%, #f3dc9b 50%, #c99a2e 100%);
    }
    .header {
      background: linear-gradient(135deg, #12172e 0%, #171d38 55%, #3d2116 100%);
      color: #fffdf9;
      padding: 28px 28px 26px;
      text-align: center;
      border-bottom: 3px solid #e7c266;
    }
    .logo-wrap {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: #ffffff;
      border: 2.5px solid #f3dc9b;
      border-radius: 22px;
      padding: 8px;
      box-shadow: 0 8px 26px rgba(0, 0, 0, 0.35);
      margin-bottom: 12px;
    }
    .logo-wrap img {
      width: 76px;
      height: 76px;
      border-radius: 14px;
      object-fit: contain;
      display: block;
    }
    .eyebrow {
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.18em;
      color: #f3dc9b;
      text-transform: uppercase;
      margin-bottom: 4px;
    }
    .title {
      font-size: 32px;
      font-weight: 900;
      letter-spacing: 0.02em;
      line-height: 1.15;
      color: #ffffff;
    }
    .tagline {
      margin-top: 6px;
      font-size: 14px;
      font-weight: 700;
      color: #fde68a;
    }
    .body {
      flex: 1;
      padding: 28px 34px 20px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      gap: 18px;
    }
    .cta-pill {
      display: inline-block;
      background: #faf4ea;
      border: 1.5px solid #c99a2e;
      color: #a93f0b;
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      padding: 7px 20px;
      border-radius: 999px;
    }
    .appeal {
      font-size: 16px;
      font-weight: 700;
      color: #171d38;
      max-width: 520px;
      line-height: 1.5;
    }
    .qr-frame {
      position: relative;
      background: #ffffff;
      border: 2px solid #e7c266;
      border-radius: 26px;
      padding: 22px;
      box-shadow: 0 14px 40px rgba(23, 29, 56, 0.12);
    }
    .qr-frame img {
      width: 310px;
      height: 310px;
      object-fit: contain;
      display: block;
    }
    .corner {
      position: absolute;
      width: 24px;
      height: 24px;
      border-color: #c85518;
      border-style: solid;
      border-width: 0;
    }
    .c-tl { top: 10px; left: 10px; border-top-width: 4px; border-left-width: 4px; border-top-left-radius: 10px; }
    .c-tr { top: 10px; right: 10px; border-top-width: 4px; border-right-width: 4px; border-top-right-radius: 10px; }
    .c-bl { bottom: 10px; left: 10px; border-bottom-width: 4px; border-left-width: 4px; border-bottom-left-radius: 10px; }
    .c-br { bottom: 10px; right: 10px; border-bottom-width: 4px; border-right-width: 4px; border-bottom-right-radius: 10px; }
    .apps {
      font-size: 13px;
      font-weight: 700;
      color: #4b4038;
    }
    .upi-box {
      background: #faf4ea;
      border: 1.5px dashed #c99a2e;
      border-radius: 14px;
      padding: 9px 22px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 15px;
      font-weight: 800;
      color: #171d38;
    }
    .bank-card {
      width: 100%;
      max-width: 580px;
      background: #faf4ea;
      border: 1.5px solid #e7c266;
      border-radius: 18px;
      padding: 16px 20px;
      text-align: left;
    }
    .bank-title {
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #c85518;
      margin-bottom: 10px;
    }
    .bank-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px 18px;
      font-size: 13px;
    }
    .bank-label {
      font-size: 10px;
      font-weight: 700;
      color: #786b61;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      display: block;
    }
    .bank-val {
      font-weight: 800;
      color: #171d38;
      word-break: break-word;
    }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 14px; }
    .footer {
      background: #171d38;
      color: #f3dc9b;
      padding: 14px 24px;
      text-align: center;
      font-size: 11px;
      font-weight: 600;
      line-height: 1.6;
    }
    .footer strong { color: #ffffff; }
    @media print {
      body { background: #ffffff; padding: 0; }
      .toolbar { display: none !important; }
      .poster {
        max-width: 100%;
        min-height: 274mm;
        border-radius: 14px;
        box-shadow: none;
      }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button class="btn" onclick="window.print()">Print / Save PDF Poster</button>
    <button class="btn btn-light" onclick="window.close()">Close</button>
  </div>
  <article class="poster">
    <div>
      <div class="top-bar"></div>
      <header class="header">
        <div class="logo-wrap">
          <img src="${logoSrc}" alt="Deo Chhath Seva Logo" />
        </div>
        <div class="eyebrow">${orgName}</div>
        <h1 class="title">DEO CHHATH SEVA</h1>
        <p class="tagline">रास्ता भी • सहायता भी • सेवा भी &nbsp;|&nbsp; देव सूर्य मंदिर, औरंगाबाद, बिहार</p>
      </header>
    </div>

    <main class="body">
      <span class="cta-pill">Scan &amp; Support Free Seva</span>
      <p class="appeal">
        देव छठ महापर्व में निःशुल्क महाप्रसाद, स्वच्छ पेयजल, चिकित्सा शिविर एवं श्रद्धालु सहायता हेतु स्वैच्छिक सहयोग करें।
      </p>

      <div class="qr-frame">
        <span class="corner c-tl"></span>
        <span class="corner c-tr"></span>
        <span class="corner c-bl"></span>
        <span class="corner c-br"></span>
        <img src="${qrSrc}" alt="Official UPI Donation QR Code" />
      </div>

      <p class="apps">Accepted on PhonePe • Google Pay • Paytm • BHIM &amp; all UPI Apps</p>
      ${upiId ? `<div class="upi-box">UPI ID: ${upiId}</div>` : ''}

      ${hasBank ? `
      <section class="bank-card">
        <div class="bank-title">Direct Bank Transfer (NEFT / IMPS / RTGS)</div>
        <div class="bank-grid">
          <div>
            <span class="bank-label">Account Holder</span>
            <span class="bank-val">${accountHolder}</span>
          </div>
          <div>
            <span class="bank-label">Bank Name</span>
            <span class="bank-val">${bankName}</span>
          </div>
          ${accountNumber ? `
          <div>
            <span class="bank-label">Account Number</span>
            <span class="bank-val mono">${accountNumber}</span>
          </div>` : ''}
          ${ifscCode ? `
          <div>
            <span class="bank-label">IFSC Code</span>
            <span class="bank-val mono">${ifscCode}</span>
          </div>` : ''}
          ${branchName ? `
          <div style="grid-column: 1 / -1;">
            <span class="bank-label">Branch</span>
            <span class="bank-val">${branchName}</span>
          </div>` : ''}
        </div>
      </section>` : ''}
    </main>

    <footer class="footer">
      <div><strong>100% Voluntary Contribution</strong> • All pilgrimage services are completely free.</div>
      <div>${websiteUrl} &nbsp;•&nbsp; ${contactEmail}${contactPhone ? ` &nbsp;•&nbsp; ${contactPhone}` : ''}</div>
    </footer>
  </article>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=820,height=980');
  if (!win) {
    window.alert('कृपया प्रिंटेबल QR पोस्टर खोलने के लिए इस साइट के पॉपअप की अनुमति दें।');
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
}
