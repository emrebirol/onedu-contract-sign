// lib/pdfUtils.js
// PDF generation using html2pdf.js with perfect dimension alignment

const BANKS = [
  { banka: 'VakifBank', hesapAdi: 'ONEDU YURTDISI EGITIM DANISMANLIGI LIMITED SIRKETI', hesaplar: [
    { doviz: 'TRY', iban: 'TR89 0001 5001 5800 7321 2751 97' },
    { doviz: 'USD', iban: 'TR65 0001 5001 5804 8022 9484 07' },
    { doviz: 'EUR', iban: 'TR34 0001 5001 5804 8022 9483 83' },
    { doviz: 'GBP', iban: 'TR48 0001 5001 5804 8023 1780 21' },
    { doviz: 'CAD', iban: 'TR80 0001 5001 5804 8023 1780 27' },
  ]},
  { banka: 'Akbank', hesapAdi: 'ONEDU YURTDISI EGITIM DANISMANLIGI LIMITED SIRKETI', hesaplar: [
    { doviz: 'USD', iban: 'TR54 0004 6010 2400 1000 1131 50' },
    { doviz: 'EUR', iban: 'TR04 0004 6010 2403 6000 1131 51' },
    { doviz: 'GBP', iban: 'TR77 0004 6010 2400 3000 1131 53' },
    { doviz: 'CAD', iban: 'TR35 0004 6010 2401 1000 1131 52' },
  ]},
  { banka: 'Garanti BBVA', hesapAdi: 'ONEDU YURTDISI EGITIM DANISMANLIGI LIMITED SIRKETI', hesaplar: [
    { doviz: 'USD', iban: 'TR67 0006 2000 1240 0009 0734 39' },
    { doviz: 'EUR', iban: 'TR40 0006 2000 1240 0009 0734 40' },
    { doviz: 'GBP', iban: 'TR13 0006 2000 1240 0009 0734 41' },
    { doviz: 'CAD', iban: 'TR83 0006 2000 1240 0009 0734 42' },
  ]},
  { banka: 'Yapi Kredi', hesapAdi: 'ONEDU YURTDISI EGITIM DANISMANLIGI LIMITED SIRKETI', hesaplar: [
    { doviz: 'USD', iban: 'TR29 0006 7010 0000 0038 4181 72' },
    { doviz: 'EUR', iban: 'TR78 0006 7010 0000 0038 4206 85' },
    { doviz: 'GBP', iban: 'TR62 0006 7010 0000 0038 4146 68' },
    { doviz: 'CAD', iban: 'TR70 0006 7010 0000 0038 4154 94' },
  ]},
  { banka: 'Is Bankasi', hesapAdi: 'ONEDU YURTDISI EGITIM DANISMANLIGI LIMITED SIRKETI', hesaplar: [
    { doviz: 'USD', iban: 'TR07 0006 4000 0021 2950 1372 17' },
    { doviz: 'EUR', iban: 'TR93 0006 4000 0021 2950 1372 21' },
    { doviz: 'GBP', iban: 'TR76 0006 4000 0021 2950 1372 36' },
    { doviz: 'CAD', iban: 'TR62 0006 4000 0021 2950 1391 37' },
  ]},
  { banka: 'Ziraat Bankasi', hesapAdi: 'ONEDU YURTDISI EGITIM DANISMANLIGI LIMITED SIRKETI', hesaplar: [
    { doviz: 'USD', iban: 'TR59 0001 0026 9496 5272 1850 02' },
    { doviz: 'EUR', iban: 'TR32 0001 0026 9496 5272 1850 03' },
    { doviz: 'GBP', iban: 'TR75 0001 0026 9496 5272 1850 05' },
    { doviz: 'CAD', iban: 'TR05 0001 0026 9496 5272 1850 04' },
  ]},
  { banka: 'QNB Finansbank', hesapAdi: 'ONEDU YURTDISI EGITIM DANISMANLIGI LIMITED SIRKETI', hesaplar: [
    { doviz: 'USD', iban: 'TR52 0011 1000 0000 0115 2336 32' },
    { doviz: 'EUR', iban: 'TR78 0011 1000 0000 0115 2336 49' },
    { doviz: 'GBP', iban: 'TR84 0011 1000 0000 0115 2336 38' },
    { doviz: 'CAD', iban: 'TR19 0011 1000 0000 0115 2336 44' },
  ]},
]

// ─── Inject signature into HTML ──────────────────────────────────────────────
function injectSignature(html, sigData) {
  if (!sigData) return html
  return html.replace(
    /<div style="border-bottom:1px solid #ccc;height:50px;"><\/div>/g,
    '<img src="' + sigData + '" style="max-height:50px;display:block;margin:0 auto;" />'
  )
}

// ─── Build bank details as HTML ──────────────────────────────────────────────
function buildBankDetailsHtml() {
  let rows = ''
  for (const bank of BANKS) {
    let ibanRows = ''
    for (const h of bank.hesaplar) {
      ibanRows += '<tr><td style="width:40px;font-weight:bold;color:#555;font-size:11px;border:1px solid #ddd;padding:4px 6px;">' + h.doviz + '</td><td style="font-family:monospace;font-size:11px;letter-spacing:0.5px;border:1px solid #ddd;padding:4px 6px;">' + h.iban + '</td></tr>'
    }
    rows += `
      <div style="margin-bottom:10px; page-break-inside:avoid;">
        <div style="background:#f8f7f4;border:1px solid #e6e4de;border-radius:4px;padding:4px 8px;font-weight:bold;font-size:11px;">${bank.banka}</div>
        <div style="font-size:8px;color:#999;padding:2px 8px;">Hesap Adi: ${bank.hesapAdi}</div>
        <table style="width:100%;border-collapse:collapse;margin:2px 0;">${ibanRows}</table>
      </div>`
  }
  return `
    <div style="page-break-before:always; padding-top:10px;">
      <h2 style="font-size:15px;color:#0A0F1E;border-bottom:2px solid #D4A853;padding-bottom:5px;margin:0 0 8px;">ONEDU Odeme Bilgileri</h2>
      <p style="font-size:10px;color:#888;margin:0 0 10px;">Odemenizi asagidaki banka hesaplarindan birine yapabilirsiniz.</p>
      ${rows}
      <p style="font-size:8px;color:#aaa;margin-top:8px;font-style:italic;">Odeme aciklamasina ogrenci adi ve sozlesme numarasini yazmanizi rica ederiz.</p>
    </div>`
}

// ─── Main: download PDF directly ─────────────────────────────────────────────
export async function downloadPremiumPDF(contract, finalHtml, signatureData) {
  const html2pdfModule = await import('html2pdf.js')
  const html2pdf = html2pdfModule.default

  // Inject signature
  let html = injectSignature(finalHtml, signatureData)

  // Append bank details for paid contracts
  if (contract.pricing && contract.pricing.netTutar > 0) {
    html += buildBankDetailsHtml()
  }

  // MATHEMATICALLY PERFECT DIMENSIONS:
  // A4 Page is 210mm wide. Left margin 10mm, Right margin 10mm.
  // Inner width = 190mm.
  // At 96 DPI, 190mm = 190 * (96 / 25.4) = 718.1102px
  // Setting the exact container width to 718px prevents html2pdf from scaling the image
  // which causes page break calculations to be offset.
  
  const fullHtml = `
    <div style="width:718px; margin:0; padding:0; font-family:'Helvetica Neue',Helvetica,Arial,sans-serif; font-size:12px; line-height:1.5; color:#1a1a1a; background:#fff; box-sizing:border-box;">
      <style>
        * { box-sizing:border-box; }
        /* Prevent slicing tables and rows in half */
        table { width:100%; border-collapse:collapse; margin:8px 0; page-break-inside:avoid; }
        tr { page-break-inside:avoid; }
        td, th { padding:6px 8px; border:1px solid #ddd; font-size:11px; line-height:1.4; }
        
        /* Prevent slicing headings and keep them with their paragraphs */
        h2 { font-size:16px; color:#0A0F1E; margin:0 0 12px; padding-bottom:6px; border-bottom:2px solid #D4A853; page-break-after:avoid; page-break-inside:avoid; }
        h3 { font-size:12px; color:#0A0F1E; margin:16px 0 5px; padding:3px 0; border-bottom:1px solid #eee; page-break-after:avoid; page-break-inside:avoid; }
        
        /* General text styling */
        p { margin:6px 0; font-size:11px; orphans:3; widows:3; page-break-inside:avoid; }
        ol, ul { padding-left:16px; margin:6px 0; }
        li { margin:3px 0; font-size:11px; page-break-inside:avoid; }
        strong { color:#111; }
        img { max-width:100%; height:auto; }
        
        /* Specific wrapper blocks in contracts.js that had thick borders */
        div[style*="border-top:2px solid #D4A853"] { page-break-inside:avoid; padding:5px 0; }
      </style>
      ${html}
    </div>
  `

  const filename = (contract.contractLabel || 'Sozlesme') + '_' + (contract.studentName || 'imzali') + '.pdf'

  await html2pdf()
    .set({
      filename: filename,
      margin: [10, 10, 10, 10], // 10mm margins map perfectly to 718px inner width
      image: { type: 'jpeg', quality: 0.95 },
      html2canvas: {
        scale: 2,          // Render at 2x quality
        useCORS: true,
        logging: false,
        windowWidth: 718,  // Must match the exact container width
      },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['css', 'legacy'] }, // removed 'avoid-all' as it creates massive blank gaps
    })
    .from(fullHtml)
    .save()
}
