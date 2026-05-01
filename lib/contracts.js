// lib/contracts.js
// Modüler Sözleşme Şablon Motoru
// 8 paket türü × 2 yaş varyantı (18+ / 18-)
// Admin-düzenlenebilir hizmetler, fiyatlar, taksitler

// ─── Storage (Cloudflare D1 — SQLite) ────────────────────────────────────────
import { getRequestContext } from '@cloudflare/next-on-pages'

function getDB() {
  return getRequestContext().env.DB
}

// Template overrides stay in-memory (rarely changed, acceptable to lose on cold start)
if (!globalThis.__templateStore) globalThis.__templateStore = new Map()
const templateStore = globalThis.__templateStore

// ─── Helper: D1 row → contract object ────────────────────────────────────────

function rowToContract(row) {
  if (!row) return null
  return {
    id: row.id,
    studentName: row.student_name,
    studentEmail: row.student_email,
    packageKey: row.package_key,
    subPackage: row.sub_package,
    ageVariant: row.age_variant,
    contractLabel: row.contract_label,
    status: row.status,
    templateHtml: row.template_html,
    finalHtml: row.final_html,
    fields: safeJSON(row.fields, []),
    services: safeJSON(row.services, []),
    pricing: safeJSON(row.pricing, null),
    installments: safeJSON(row.installments, []),
    prefilledFields: safeJSON(row.prefilled_fields, {}),
    extras: safeJSON(row.extras, {}),
    ekHizmetler: safeJSON(row.ek_hizmetler, []),
    adminFee: safeJSON(row.admin_fee, null),
    dogrudanOdeme: safeJSON(row.dogrudan_odeme, null),
    danismanAdi: row.danisman_adi,
    message: row.message,
    signatureData: row.signature_data,
    filledFields: safeJSON(row.filled_fields, {}),
    expiresAt: row.expires_at,
    signedAt: row.signed_at,
    createdAt: row.created_at,
    audit: safeJSON(row.audit, {}),
  }
}

function safeJSON(str, fallback) {
  if (!str) return fallback
  try { return JSON.parse(str) } catch { return fallback }
}

// ─── Contract CRUD (Cloudflare D1) ──────────────────────────────────────────

export async function saveContract(id, data) {
  const db = getDB()
  const contract = { id, ...data, createdAt: new Date().toISOString() }

  await db.prepare(`
    INSERT INTO contracts (id, student_name, student_email, package_key, sub_package, age_variant, contract_label, status, template_html, final_html, fields, services, pricing, installments, prefilled_fields, extras, ek_hizmetler, admin_fee, dogrudan_odeme, danisman_adi, message, signature_data, filled_fields, expires_at, signed_at, created_at, audit)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    id,
    data.studentName || '',
    data.studentEmail || '',
    data.packageKey || '',
    data.subPackage || '',
    data.ageVariant || '18+',
    data.contractLabel || '',
    data.status || 'pending',
    data.templateHtml || '',
    data.finalHtml || '',
    JSON.stringify(data.fields || []),
    JSON.stringify(data.services || []),
    JSON.stringify(data.pricing || null),
    JSON.stringify(data.installments || []),
    JSON.stringify(data.prefilledFields || {}),
    JSON.stringify(data.extras || {}),
    JSON.stringify(data.ekHizmetler || []),
    JSON.stringify(data.adminFee || null),
    JSON.stringify(data.dogrudanOdeme || null),
    data.danismanAdi || '',
    data.message || '',
    data.signatureData || '',
    JSON.stringify(data.filledFields || {}),
    data.expiresAt || '',
    data.signedAt || '',
    contract.createdAt,
    JSON.stringify(data.audit || {}),
  ).run()

  return contract
}

export async function getContract(id) {
  const db = getDB()
  const row = await db.prepare('SELECT * FROM contracts WHERE id = ?').bind(id).first()
  return rowToContract(row)
}

export async function getAllContracts() {
  const db = getDB()
  const { results } = await db.prepare('SELECT * FROM contracts ORDER BY created_at DESC').all()
  return (results || []).map(rowToContract)
}

export async function updateContract(id, updates) {
  const existing = await getContract(id)
  if (!existing) return null

  const merged = { ...existing, ...updates }

  await getDB().prepare(`
    UPDATE contracts SET
      student_name = ?, student_email = ?, package_key = ?, sub_package = ?,
      age_variant = ?, contract_label = ?, status = ?, template_html = ?,
      final_html = ?, fields = ?, services = ?, pricing = ?, installments = ?,
      prefilled_fields = ?, extras = ?, ek_hizmetler = ?, admin_fee = ?,
      dogrudan_odeme = ?, danisman_adi = ?, message = ?, signature_data = ?,
      filled_fields = ?, expires_at = ?, signed_at = ?, audit = ?
    WHERE id = ?
  `).bind(
    merged.studentName || '',
    merged.studentEmail || '',
    merged.packageKey || '',
    merged.subPackage || '',
    merged.ageVariant || '18+',
    merged.contractLabel || '',
    merged.status || 'pending',
    merged.templateHtml || '',
    merged.finalHtml || '',
    JSON.stringify(merged.fields || []),
    JSON.stringify(merged.services || []),
    JSON.stringify(merged.pricing || null),
    JSON.stringify(merged.installments || []),
    JSON.stringify(merged.prefilledFields || {}),
    JSON.stringify(merged.extras || {}),
    JSON.stringify(merged.ekHizmetler || []),
    JSON.stringify(merged.adminFee || null),
    JSON.stringify(merged.dogrudanOdeme || null),
    merged.danismanAdi || '',
    merged.message || '',
    merged.signatureData || '',
    JSON.stringify(merged.filledFields || {}),
    merged.expiresAt || '',
    merged.signedAt || '',
    JSON.stringify(merged.audit || {}),
    id,
  ).run()

  return merged
}

export async function deleteContract(id) {
  await getDB().prepare('DELETE FROM contracts WHERE id = ?').bind(id).run()
  return true
}

// ─── ONEDU Sabit Bilgiler ────────────────────────────────────────────────────
const ONEDU_INFO = {
  unvan: 'ONEDU YURTDIŞI EĞİTİM DANIŞMANLIK LTD. ŞTİ.',
  adres: 'Suadiye, Kazım Özalp Sk. Cumhuriyet Apt. No:38 Daire:4 Kat:2, 34740 Kadıköy / İstanbul',
  vergiDairesi: 'Erenköy V.D. - 6430727909',
  telefon: '+90 (216) 504 52 92',
  eposta: 'info@onedu.com.tr',
}

// ─── Ortak Bloklar ──────────────────────────────────────────────────────────

function renderTaraflarBlock(ageVariant, data) {
  if (ageVariant === '18-') {
    return `
<h3>1. TARAFLAR</h3>
<p><strong>1.1. DANIŞMAN (ONEDU)</strong></p>
<table>
  <tr><td><strong>Unvan</strong></td><td>${ONEDU_INFO.unvan}</td></tr>
  <tr><td><strong>Adres</strong></td><td>${ONEDU_INFO.adres}</td></tr>
  <tr><td><strong>Vergi Dairesi / No</strong></td><td>${ONEDU_INFO.vergiDairesi}</td></tr>
  <tr><td><strong>Telefon</strong></td><td>${ONEDU_INFO.telefon}</td></tr>
  <tr><td><strong>E-Posta</strong></td><td>${ONEDU_INFO.eposta}</td></tr>
</table>
<p><strong>1.2. ÖĞRENCİ (18 Yaşından Küçük):</strong></p>
<table>
  <tr><td><strong>Adı Soyadı</strong></td><td>{{öğrenci_adı}}</td></tr>
  <tr><td><strong>T.C. Kimlik No</strong></td><td>{{tc_kimlik}}</td></tr>
</table>
<p><strong>1.3. VELİ (Yasal Temsilci):</strong></p>
<table>
  <tr><td><strong>Adı Soyadı</strong></td><td>{{veli_adı}}</td></tr>
  <tr><td><strong>T.C. Kimlik No</strong></td><td>{{veli_tc}}</td></tr>
  <tr><td><strong>Adres</strong></td><td>{{adres}}</td></tr>
  <tr><td><strong>Telefon</strong></td><td>{{telefon}}</td></tr>
  <tr><td><strong>E-Posta</strong></td><td>{{eposta}}</td></tr>
</table>
<p><em>(İşbu sözleşmede Öğrenci ve Veli birlikte "DANIŞAN" olarak anılacaktır.)</em></p>`
  }

  // 18+ → Öğrenci sözleşmesi
  return `
<h3>1. TARAFLAR</h3>
<p><strong>1.1. DANIŞMAN (ONEDU):</strong></p>
<table>
  <tr><td><strong>Unvan</strong></td><td>${ONEDU_INFO.unvan}</td></tr>
  <tr><td><strong>Adres</strong></td><td>${ONEDU_INFO.adres}</td></tr>
  <tr><td><strong>Vergi Dairesi / No</strong></td><td>${ONEDU_INFO.vergiDairesi}</td></tr>
  <tr><td><strong>Telefon</strong></td><td>${ONEDU_INFO.telefon}</td></tr>
  <tr><td><strong>E-Posta</strong></td><td>${ONEDU_INFO.eposta}</td></tr>
</table>
<p><strong>1.2. ÖĞRENCİ:</strong></p>
<table>
  <tr><td><strong>Adı Soyadı</strong></td><td>{{öğrenci_adı}}</td></tr>
  <tr><td><strong>T.C. Kimlik No</strong></td><td>{{tc_kimlik}}</td></tr>
  <tr><td><strong>Adres</strong></td><td>{{adres}}</td></tr>
  <tr><td><strong>Telefon</strong></td><td>{{telefon}}</td></tr>
  <tr><td><strong>E-Posta</strong></td><td>{{eposta}}</td></tr>
</table>`
}

function renderFiyatBlock(pricing) {
  if (!pricing || (!pricing.listeFiyati && !pricing.netTutar)) return ''
  const rows = []
  if (pricing.listeFiyati) {
    rows.push(`<tr><td>Liste Fiyatı</td><td style="text-align:right;"><strong>${formatMoney(pricing.listeFiyati)} ${pricing.paraBirimi || 'USD'}</strong></td></tr>`)
  }
  if (pricing.indirimTutari) {
    rows.push(`<tr><td>Özel İndirim</td><td style="text-align:right;color:#16a34a;">-${formatMoney(pricing.indirimTutari)} ${pricing.paraBirimi || 'USD'}</td></tr>`)
  }
  if (pricing.indirimOrani) {
    rows.push(`<tr><td>İndirim Oranı</td><td style="text-align:right;color:#16a34a;">%${pricing.indirimOrani}</td></tr>`)
  }
  const net = pricing.netTutar || (pricing.listeFiyati - (pricing.indirimTutari || 0))
  rows.push(`<tr style="background:#fef3c7;"><td><strong>NET ÖDENECEK TUTAR</strong></td><td style="text-align:right;"><strong>${formatMoney(net)} ${pricing.paraBirimi || 'USD'}</strong></td></tr>`)
  
  return `
<h3>ÜCRET HESAPLAMASI</h3>
<table>${rows.join('')}</table>`
}

function renderTaksitBlock(installments) {
  if (!installments || installments.length === 0) return ''
  let rows = installments.map((t, i) => 
    `<tr><td>${i + 1}. Taksit</td><td>${t.tarih}</td><td style="text-align:right;"><strong>${formatMoney(t.tutar)} ${t.paraBirimi || 'USD'}</strong></td></tr>`
  ).join('')
  const toplam = installments.reduce((s, t) => s + (t.tutar || 0), 0)
  rows += `<tr style="background:#f0fdf4;"><td colspan="2"><strong>TOPLAM</strong></td><td style="text-align:right;"><strong>${formatMoney(toplam)} ${installments[0]?.paraBirimi || 'USD'}</strong></td></tr>`

  return `
<h3>TAKSİT PLANI</h3>
<table>
  <tr><td><strong>Taksit</strong></td><td><strong>Ödeme Tarihi</strong></td><td style="text-align:right;"><strong>Tutar</strong></td></tr>
  ${rows}
</table>
<p><strong>Gecikme:</strong> Taksit ödemesinin belirtilen tarihte yapılmaması halinde ONEDU, hizmeti askıya alma ve/veya sözleşmeyi tek taraflı feshetme hakkını saklı tutar. Bu durumda yapılmış ödemelerin iadesi, sözleşmenin cayma ve iade politikası hükümlerine tabidir.</p>
<p><strong>Taksitli Ödemelerde İptal:</strong> Taksit planı ile ödeme yapan öğrencilerin, sözleşme tarihinden itibaren <strong>30 (otuz) gün</strong> içerisinde iptal talebinde bulunması halinde; bu süre zarfında yapılmış olan ödeme(ler) iade edilmez, ancak öğrenci kalan taksit ödemelerinden <strong>mesul tutulmaz.</strong> 30 günlük süre aşıldıktan sonra yapılan iptal taleplerinde sözleşmenin cayma ve iade politikası hükümleri uygulanır.</p>`
}

function renderHizmetBlock(services) {
  if (!services || services.length === 0) return ''
  const filtered = services.filter(s => s.hizmet && s.hizmet.trim())
  if (filtered.length === 0) return ''
  const hasSeans = filtered.some(s => s.seans)
  const rows = filtered.map(s => {
    const seansCol = hasSeans ? `<td style="text-align:center;">${s.seans ? s.seans + ' Seans' : '—'}</td>` : ''
    return `<tr><td>${s.hizmet}</td><td>${s.detay || ''}</td>${seansCol}</tr>`
  }).join('')
  const seansHeader = hasSeans ? '<td style="text-align:center;"><strong>Seans</strong></td>' : ''
  return `
<h3>HİZMET KAPSAMI</h3>
<table>
  <tr><td><strong>Hizmet</strong></td><td><strong>Detay</strong></td>${seansHeader}</tr>
  ${rows}
</table>`
}

function renderKvkkBlock(ageVariant) {
  const riza = ageVariant === '18-'
    ? 'Veli, öğrenci adına bu veri işleme ve yurt dışına veri aktarımı süreçlerine açık rıza gösterdiğini beyan eder.'
    : 'Öğrenci, bu veri işleme ve yurt dışına veri aktarımı süreçlerine, işbu sözleşmeyi imzalayarak açık rıza gösterdiğini beyan eder.'
  return `
<h3>KİŞİSEL VERİLERİN KORUNMASI (KVKK)</h3>
<p>Öğrenciye / Danışana ait kişisel veriler (ad, soyad, T.C. kimlik no, iletişim bilgileri, akademik bilgiler vb.) 6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") kapsamında, yalnızca hizmetin ifası amacıyla işlenir.</p>
<p>Bu veriler, başvuru yapılan yurt dışındaki eğitim kurumları, konsolosluklar ve ilgili resmi makamlarla paylaşılabilir.</p>
<p>${riza}</p>
<p><strong>Veri Saklama Süresi:</strong> Kişisel veriler, sözleşmenin sona ermesinden itibaren <strong>5 (beş) yıl</strong> süreyle yasal yükümlülükler kapsamında arşivlenir, ardından imha edilir.</p>
<p>Kişisel verilerin silinmesi, düzeltilmesi veya işlenmesine itiraz talebi <strong>${ONEDU_INFO.eposta}</strong> adresine yazılı olarak iletilir.</p>`
}

function renderSorumlulukBlock(packageType) {
  // packageType: 'universite' | 'egitim_kurumu' | 'vize'
  if (packageType === 'vize') {
    return `
<h3>SORUMLULUĞUN SINIRLANDIRILMASI</h3>
<p><strong>Vize Garantisi Bulunmaması:</strong> ONEDU'nun sunduğu hizmet, vize başvuru sürecinin yönetilmesinden ibarettir. Vize başvuru sonuçları tamamen ilgili konsolosluk ve göçmenlik makamlarının yetkisinde olup ONEDU'nun kontrolü dışındadır.</p>
<p>ONEDU, vize başvurusunun onaylanacağı yönünde <strong>açık ya da zımni bir garanti vermez.</strong></p>
<p>Vize başvurusunun reddedilmesi durumunda, ONEDU'nun hizmeti eksiksiz ifa edilmiş sayılır ve bu durum ücret iadesi hakkı doğurmaz.</p>`
  }
  if (packageType === 'egitim_kurumu') {
    return `
<h3>SORUMLULUĞUN SINIRLANDIRILMASI</h3>
<p><strong>Kontenjan ve Vize Garantisi Bulunmaması:</strong> ONEDU'nun sunduğu hizmet, eğitim kurumu seçimi, kayıt işlemleri ve vize başvuru sürecinin yönetilmesinden ibarettir. Eğitim kurumlarının kontenjan kararları ve vize başvuru sonuçları tamamen ilgili kurum, konsolosluk ve göçmenlik dairelerinin yetkisinde olup ONEDU'nun kontrolü dışındadır.</p>
<p>ONEDU, herhangi bir eğitim kurumundan kabul veya kontenjan sağlanacağı ya da vize başvurusunun onaylanacağı yönünde <strong>açık ya da zımni bir garanti vermez.</strong></p>
<p>Eğitim kurumundan ret gelmesi veya vize başvurusunun reddedilmesi durumunda, ONEDU'nun hizmeti eksiksiz ifa edilmiş sayılır ve bu durum ücret iadesi hakkı doğurmaz.</p>`
  }
  // universite (default — Premier, Plus, Europe, Flex, Graduate)
  if (packageType === 'egitim_programi') {
    return `
<h3>SORUMLULUĞUN SINIRLANDIRILMASI</h3>
<p><strong>Program Garantisi Bulunmaması:</strong> ONEDU'nun sunduğu hizmet, eğitim programının organize edilmesi ve içeriğin sunulmasından ibarettir. Program sonunda elde edilecek akademik veya mesleki kazanımlar, öğrencinin bireysel performansına bağlı olup ONEDU'nun kontrolü dışındadır.</p>
<p>ONEDU, programdan belirli bir akademik veya kariyer sonucu elde edileceği yönünde <strong>açık ya da zımni bir garanti vermez.</strong></p>`
  }
  // universite (default)
  return `
<h3>SORUMLULUĞUN SINIRLANDIRILMASI</h3>
<p><strong>Kabul ve Vize Garantisi Bulunmaması:</strong> ONEDU'nun sunduğu hizmet, akademik danışmanlık ve başvuru süreç yönetiminden ibarettir. Üniversite kabul kararları ve vize başvuru sonuçları tamamen ilgili kurumların (üniversite, konsolosluk, göçmenlik daireleri vb.) yetkisinde olup ONEDU'nun kontrolü dışındadır.</p>
<p>ONEDU, herhangi bir üniversiteden kabul alınacağı veya vize başvurusunun onaylanacağı yönünde <strong>açık ya da zımni bir garanti vermez.</strong></p>
<p>Başvurulan üniversitelerden ret gelmesi veya vize başvurusunun reddedilmesi durumunda, ONEDU'nun hizmeti eksiksiz ifa edilmiş sayılır ve bu durum ücret iadesi hakkı doğurmaz.</p>`
}

function renderToplantiIptalBlock() {
  return `
<h3>TOPLANTI VE OTURUM İPTAL POLİTİKASI</h3>
<p>ONEDU bünyesinde planlanan tüm online ve yüz yüze toplantılar (Stratejist, Klinik Psikolog, Essay Mentör, Danışmanlık oturumları vb.) aşağıdaki iptal politikasına tabidir:</p>
<ol>
<li><strong>24 Saat Öncesine Kadar İptal:</strong> Planlanan toplantı saatine en az <strong>24 (yirmi dört) saat</strong> kala yapılan iptal taleplerinde, toplantı başka bir tarihe revize edilir.</li>
<li><strong>24 Saatten Az Sürede İptal:</strong> Toplantı saatine 24 saatten az bir süre kala yapılan iptallerde, <strong>mücbir sebepler (doğal afet, ağır hastalık vb.) dışında</strong> ilgili oturumun yerine telafi/cover dersi yapılmaz ve oturum hakkı kullanılmış sayılır.</li>
<li><strong>Katılmama (No-Show):</strong> Bildirim yapılmaksızın toplantıya katılınmaması halinde oturum hakkı <strong>otomatik olarak düşer.</strong></li>
</ol>`
}

function renderBelgeYukumlulukBlock(ageVariant) {
  const muhatap = ageVariant === '18-' ? 'Öğrenci ve Veli' : 'Öğrenci'
  return `
<h3>ÖĞRENCİ / VELİ YÜKÜMLÜLÜKLERİ</h3>
<p><strong>Belge Teslimi:</strong> ${muhatap}, başvuru süreçleri için gerekli olan tüm bilgi ve belgeleri (transkript, diploma, dil sınav sonuçları, pasaport, referans mektupları, finansal belgeler vb.) ONEDU'nun belirlediği takvim ve formatlarda, eksiksiz ve doğru olarak teslim etmeyi kabul ve taahhüt eder.</p>
<p><strong>Gecikme ve Eksiklik:</strong> Belgelerin geç, eksik veya hatalı teslim edilmesi durumunda oluşacak başvuru reddi, fırsat kaybı veya ek masraflardan ONEDU sorumlu tutulamaz. Gecikme nedeniyle başvuru döneminin kaçırılması halinde hizmet ifa edilmiş sayılır.</p>
<p><strong>Doğruluk:</strong> ${muhatap}, sunulan tüm bilgilerin doğruluğunu teyit eder. Gerçeğe aykırı beyan nedeniyle oluşacak her türlü hukuki ve mali sorumluluk ${muhatap}'ya aittir.</p>
<p><strong>İşbirliği:</strong> ${muhatap}, ONEDU tarafından planlanan toplantılara, oturumlara ve belirlenen zaman çizelgesine uyacağını kabul eder.</p>`
}

function renderVizeBelgeYukumlulukBlock(ageVariant) {
  const muhatap = ageVariant === '18-' ? 'Başvuru sahibi ve Veli' : 'Başvuru sahibi'
  return `
<h3>BAŞVURU SAHİBİ / VELİ YÜKÜMLÜLÜKLERİ</h3>
<p><strong>Belge Teslimi:</strong> ${muhatap}, vize başvuru süreci için gerekli tüm bilgi ve belgeleri ONEDU'nun belirlediği takvim ve formatlarda, eksiksiz ve doğru şekilde teslim etmeyi kabul ve taahhüt eder.</p>
<p><strong>Gecikme ve Eksiklik:</strong> Belgelerin geç, eksik veya hatalı teslim edilmesi durumunda oluşabilecek başvuru reddi, fırsat kaybı veya ek masraflardan ONEDU sorumlu tutulamaz. Gecikme nedeniyle başvuru döneminin kaçırılması halinde hizmet ifa edilmiş sayılır.</p>
<p><strong>Doğruluk:</strong> ${muhatap}, sunulan tüm bilgilerin doğruluğunu teyit eder. Gerçeğe aykırı beyan nedeniyle oluşabilecek her türlü hukuki ve mali sorumluluk başvuru sahibine aittir.</p>
<p><strong>İşbirliği:</strong> ${muhatap}, ONEDU tarafından planlanan toplantılara, yönlendirmelere ve belirlenen zaman çizelgesine uyacağını kabul eder.</p>`
}

function renderEkHizmetlerBlock(ekHizmetler, paraBirimi) {
  if (!ekHizmetler || ekHizmetler.length === 0) return ''
  const filtered = ekHizmetler.filter(e => e.hizmet && e.hizmet.trim())
  if (filtered.length === 0) return ''
  const birim = paraBirimi || 'USD'
  const hasSeans = filtered.some(e => e.seans)
  const hasIndirim = filtered.some(e => e.indirim)
  const rows = filtered.map(e => {
    const seansCol = hasSeans ? `<td style="text-align:center;">${e.seans ? e.seans + ' Seans' : '—'}</td>` : ''
    const indirimCol = hasIndirim ? `<td style="text-align:right;">${e.indirim ? '-' + formatMoney(e.indirim) + ' ' + birim : '—'}</td>` : ''
    const net = (e.fiyat || 0) - (e.indirim || 0)
    return `<tr><td>${e.hizmet}</td><td>${e.detay || ''}</td>${seansCol}<td style="text-align:right;">${e.fiyat ? formatMoney(e.fiyat) + ' ' + birim : '—'}</td>${indirimCol}${hasIndirim ? `<td style="text-align:right;font-weight:bold;">${formatMoney(net)} ${birim}</td>` : ''}</tr>`
  }).join('')
  const seansHeader = hasSeans ? '<td style="text-align:center;"><strong>Seans</strong></td>' : ''
  const indirimHeader = hasIndirim ? '<td style="text-align:right;"><strong>İndirim</strong></td>' : ''
  const netHeader = hasIndirim ? '<td style="text-align:right;"><strong>Net</strong></td>' : ''
  const toplam = filtered.reduce((s, e) => s + ((e.fiyat || 0) - (e.indirim || 0)), 0)
  const colCount = 3 + (hasSeans ? 1 : 0) + (hasIndirim ? 2 : 0)
  return `
<h3>EK HİZMETLER</h3>
<p>Aşağıdaki ek hizmetler, tarafların karşılıklı mutabakatı ile bu sözleşme kapsamına dahil edilmiştir:</p>
<table>
  <tr><td><strong>Hizmet</strong></td><td><strong>Detay</strong></td>${seansHeader}<td style="text-align:right;"><strong>Ücret</strong></td>${indirimHeader}${netHeader}</tr>
  ${rows}
  <tr style="background:#f0fdf4;"><td colspan="${colCount - 1}" style="text-align:right;"><strong>Ek Hizmet Toplamı:</strong></td><td style="text-align:right;"><strong>${formatMoney(toplam)} ${birim}</strong></td></tr>
</table>`
}

function renderAdminFeeBlock(adminFee) {
  if (!adminFee || !adminFee.enabled) return ''
  return `
<h3>ADMINISTRATION FEE (İDARİ İŞLEM ÜCRETİ)</h3>
<p>Tüm program ücretlerinin vize başvurusu öncesinde doğrudan eğitim kurumuna ödendiği ülkelerde (İrlanda, Malta, Schengen bölgesi vb.) ONEDU'ya ayrıca aşağıdaki idari işlem ücreti ödenir:</p>
<p><strong>Tutar:</strong> ${adminFee.tutar ? formatMoney(adminFee.tutar) + ' ' + (adminFee.paraBirimi || 'USD') : '—'}</p>
<ol>
<li><strong>Vize Reddi / Programa Gidememe:</strong> Vize başvurusunun reddedilmesi, programın iptal edilmesi veya herhangi bir nedenle öğrencinin programa katılamaması durumunda, okul tarafından iade yapılsa dahi Administration Fee tutarı ONEDU'nun hizmet bedeli olarak <strong>iade edilmez.</strong></li>
<li><strong>Vize Onayı ve Programa Başlama:</strong> Öğrencinin vizesi onaylanarak programa fiilen başlaması halinde, Administration Fee tutarı öğrencinin <strong>ödeme tarihindeki kur üzerinden</strong> kendisine iade edilir. Ödeme TL olarak yapılmış ise ödemenin yapıldığı gündeki TCMB efektif satış kuru esas alınarak döviz karşılığı TL olarak iade edilir.</li>
</ol>`
}

function renderKayitUcretiBlock(kayitUcreti, paraBirimi) {
  const tutar = kayitUcreti || 500
  const birim = paraBirimi || 'USD'
  return `
<h3>KAYIT ÜCRETİ VE ÖDEME PLANI</h3>
<p><strong>Kayıt Ücreti:</strong> Sözleşmenin imzalanmasıyla birlikte, öğrenci için kontenjan ayrılması ve dosya açılış işlemleri kapsamında <strong>${formatMoney(tutar)} ${birim}</strong> tutarında kayıt ücreti peşin olarak ödenir.</p>
<p><strong>İade Edilmezlik:</strong> İşbu kayıt ücreti, vize reddi dahil olmak üzere <strong>hiçbir koşulda iade edilmez.</strong> Bu tutar, ONEDU'nun hizmet ifasına başlaması karşılığında alınmakta olup, sonucun olumlu veya olumsuz olmasından bağımsızdır.</p>
<p><strong>Kalan Ödeme:</strong> Toplam tutardan kayıt ücreti düşüldükten sonra kalan bakiye, aşağıdaki tarihlerden <strong>en erken gerçekleşeninde</strong> eksiksiz olarak ödenmelidir:</p>
<ol>
<li>Program başlangıç tarihine <strong>4 (dört) hafta</strong> kala,</li>
<li>Vize onayını takip eden <strong>5 (beş) iş günü</strong> içerisinde,</li>
<li>ONEDU veya eğitim kurumunun yazılı olarak bildirdiği <strong>spesifik ödeme tarihi.</strong></li>
</ol>`
}

function renderDogrudanOdemeBlock(dogrudan) {
  if (!dogrudan || !dogrudan.enabled) return ''
  return `
<h3>OKULA DOĞRUDAN ÖDEME</h3>
<p>Tarafların karşılıklı mutabakatı ile kayıt ücreti sonrasında kalan program ücreti, Öğrenci/Veli tarafından <strong>doğrudan eğitim kurumuna</strong> ödenecektir.</p>
<p>Bu durumda ONEDU, kalan ücretin tahsilatı ve eğitim kurumuna transferi konusunda <strong>hiçbir sorumluluk taşımaz.</strong> Ödemenin zamanında ve eksiksiz yapılması tamamen Öğrenci/Veli'nin yükümlülüğündedir.</p>
<p>Eğitim kurumuna yapılan ödemenin gecikmesi, eksik yapılması veya yapılmaması nedeniyle doğacak kontenjan kaybı, kayıt iptali veya ek masraflardan ONEDU sorumlu tutulamaz.</p>`
}

const BANKA_BILGILERI = [
  { banka: 'VakıfBank', hesapAdi: 'ONEDU YURTDISI EGITIM DANISMANLIGI LIMITED SIRKETI', hesaplar: [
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
  { banka: 'Yapı Kredi', hesapAdi: 'ONEDU YURTDISI EGITIM DANISMANLIGI LIMITED SIRKETI', hesaplar: [
    { doviz: 'USD', iban: 'TR29 0006 7010 0000 0038 4181 72' },
    { doviz: 'EUR', iban: 'TR78 0006 7010 0000 0038 4206 85' },
    { doviz: 'GBP', iban: 'TR62 0006 7010 0000 0038 4146 68' },
    { doviz: 'CAD', iban: 'TR70 0006 7010 0000 0038 4154 94' },
  ]},
  { banka: 'İş Bankası', hesapAdi: 'ONEDU YURTDISI EGITIM DANISMANLIGI LIMITED SIRKETI', hesaplar: [
    { doviz: 'USD', iban: 'TR07 0006 4000 0021 2950 1372 17' },
    { doviz: 'EUR', iban: 'TR93 0006 4000 0021 2950 1372 21' },
    { doviz: 'GBP', iban: 'TR76 0006 4000 0021 2950 1372 36' },
    { doviz: 'CAD', iban: 'TR62 0006 4000 0021 2950 1391 37' },
  ]},
  { banka: 'Ziraat Bankası', hesapAdi: 'ONEDU YURTDISI EGITIM DANISMANLIGI LIMITED SIRKETI', hesaplar: [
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

function renderMucbirSebepBlock() {
  return `
<h3>MÜCBİR SEBEPLER</h3>
<p>Savaş, doğal afet, salgın hastalık (pandemi), hükümet kararları, ambargo, grev, terör, siber saldırı veya tarafların kontrolü dışındaki benzer olağanüstü durumlar mücbir sebep sayılır.</p>
<p>Mücbir sebebin devamı süresince tarafların yükümlülükleri askıya alınır ve bu süre zarfında yükümlülüklerin yerine getirilmemesi <strong>temerrüt teşkil etmez.</strong></p>
<p>Mücbir sebebin <strong>60 (altmış) günü</strong> aşması halinde taraflardan her biri, karşı tarafa yazılı bildirimde bulunarak sözleşmeyi tazminatsız olarak feshedebilir. Bu durumda henüz ifa edilmemiş hizmetlere ilişkin ödeme iadesi yapılır.</p>`
}

function renderTebligatBlock(ageVariant) {
  const muhatap = ageVariant === '18-' ? 'Veli' : 'Öğrenci'
  return `
<h3>TEBLİGAT</h3>
<p>Taraflar, işbu sözleşmede belirtilen adres ve e-posta bilgilerini yasal tebligat adresi olarak kabul eder.</p>
<p>Adres veya iletişim bilgisi değişikliği, değişiklik tarihinden itibaren <strong>7 (yedi) iş günü</strong> içerisinde karşı tarafa yazılı olarak bildirilmelidir. Bildirim yapılmadığı takdirde sözleşmedeki mevcut adrese yapılan tebligatlar geçerli sayılır.</p>
<p>E-posta yoluyla yapılan bildirimler, gönderildiği andan itibaren tebliğ edilmiş kabul edilir.</p>`
}

function renderFikriMulkiyetBlock() {
  return `
<h3>FİKRİ MÜLKİYET</h3>
<p>ONEDU tarafından hazırlanan stratejik planlar, yol haritaları, başvuru stratejileri, essay/SoP geri bildirimleri, sunum materyalleri ve diğer tüm çıktılar ONEDU'nun fikri mülkiyetindedir.</p>
<p>Bu materyaller yalnızca sözleşme kapsamındaki öğrenci tarafından kullanılabilir. Üçüncü kişilerle paylaşılması, kopyalanması, çoğaltılması veya ticari amaçla kullanılması <strong>yasaktır.</strong></p>
<p>İhlal durumunda ONEDU, yasal haklarını kullanma ve tazminat talep etme hakkını saklı tutar.</p>`
}

function renderMahkemeBlock() {
  return `
<h3>YETKİLİ MAHKEME</h3>
<p>İşbu sözleşmeden doğacak uyuşmazlıklarda <strong>İstanbul Anadolu Mahkemeleri ve İcra Daireleri</strong> yetkilidir.</p>`
}

function renderImzaBlock(ageVariant, contractId) {
  const tarih = `{{imza_tarihi}}`
  const contractNo = contractId ? `<p style="font-size:10px;color:#888;margin-top:12px;">Sözleşme No: ${contractId}</p>` : ''
  const eImzaRef = `<p style="font-size:11px;color:#666;margin-top:8px;"><em>Taraflar, işbu sözleşmenin 6098 sayılı Türk Borçlar Kanunu ve 5070 sayılı Elektronik İmza Kanunu hükümleri çerçevesinde elektronik ortamda imzalanmasının, ıslak imza ile aynı hukuki geçerliliğe sahip olduğunu kabul eder.</em></p>`
  const kurumSide = `
    <div style="flex:1;text-align:center;">
      <p style="color:#888;font-size:12px;margin-bottom:8px;">ONEDU YURTDIŞI EĞİTİM</p>
      <img src="/onedu-stamp.png" style="height:70px;margin:0 auto;display:block;opacity:0.9;" />
      <p style="font-size:10px;color:#888;margin-top:4px;">Kurum kaşesi</p>
    </div>`

  if (ageVariant === '18-') {
    return `
<div style="margin-top:32px;padding-top:20px;border-top:2px solid #D4A853;">
  <p>İşbu Anlaşma <strong>${tarih}</strong> tarihinde geçerli olacak şekilde 2 orijinal kopya halinde elektronik olarak imza altına alınmıştır.</p>
  <p><em>Yukarıda şartları belirtilen anlaşmayı okudum ve tüm şart ve yükümlülüklerini kabul ettim.</em></p>
  ${eImzaRef}
  <div style="display:flex;gap:40px;margin-top:24px;">
    ${kurumSide}
    <div style="flex:1;text-align:center;">
      <p style="color:#888;font-size:12px;margin-bottom:8px;">VELİ (Kendi adına asaleten, Öğrenci adına velayeten)</p>
      <div style="border-bottom:1px solid #ccc;height:50px;"></div>
      <p style="font-size:11px;color:#888;margin-top:4px;">Veli Adı Soyadı: {{veli_adı}}</p>
    </div>
  </div>
  ${contractNo}
</div>`
  }

  return `
<div style="margin-top:32px;padding-top:20px;border-top:2px solid #D4A853;">
  <p>İşbu Anlaşma <strong>${tarih}</strong> tarihinde geçerli olacak şekilde 2 orijinal kopya halinde elektronik olarak imza altına alınmıştır.</p>
  <p><em>Yukarıda şartları belirtilen anlaşmayı okudum ve tüm şart ve yükümlülüklerini kabul ettim.</em></p>
  ${eImzaRef}
  <div style="display:flex;gap:40px;margin-top:24px;">
    ${kurumSide}
    <div style="flex:1;text-align:center;">
      <p style="color:#888;font-size:12px;margin-bottom:8px;">Öğrenci</p>
      <div style="border-bottom:1px solid #ccc;height:50px;"></div>
      <p style="font-size:11px;color:#888;margin-top:4px;">Öğrenci Adı Soyadı: {{öğrenci_adı}}</p>
    </div>
  </div>
  ${contractNo}
</div>`
}

function formatMoney(n) {
  if (typeof n !== 'number') return n
  return n.toLocaleString('tr-TR')
}

// ─── Paket Şablonları ────────────────────────────────────────────────────────
// Her paket: { label, key, defaultServices[], defaultPricing, contentHtml(data) }

// Hizmet listesinden dinamik kapsam özeti üretir (admin düzenlemelerini yansıtır)
function buildKapsamText(services) {
  if (!services || services.length === 0) return ''
  return services
    .filter(s => s.hizmet && s.hizmet.trim())
    .map(s => {
      if (s.seans) return `${s.seans} Saat ${s.hizmet}`
      return s.hizmet
    })
    .join(', ')
}

const PACKAGE_TEMPLATES = {
  // ━━━ ADMIT PREMIER ━━━
  admit_premier: {
    key: 'admit_premier',
    label: 'Admit Premier',
    description: 'Ivy League, Top 50 ve Oxbridge hedefleyen en kapsamlı paket',
    subPackages: [
      { key: '1yil', label: 'Premier 1 Yıl', defaultPrice: 15000, kapsam: 'Sınırsız Başvuru, 10 Saat Danışmanlık, 6 Saat Stratejist, 15 Saat Essay Mentor, 25 Saat BoundLearn AI' },
      { key: '2yil', label: 'Premier 2 Yıl', defaultPrice: 18750, kapsam: 'Sınırsız Başvuru, 15 Saat Danışmanlık, 10 Saat Stratejist, 20 Saat Essay Mentor, 25 Saat BoundLearn AI' },
      { key: '3yil', label: 'Premier 3 Yıl', defaultPrice: 24500, kapsam: 'Sınırsız Başvuru, 20 Saat Danışmanlık, 20 Saat Stratejist, 30 Saat Essay Mentor, 25 Saat BoundLearn AI' },
    ],
    defaultServices: [
      { hizmet: 'Sınırsız Üniversite Başvurusu', detay: 'Akademik profile uygun sınırsız sayıda üniversiteye başvuru', seans: '' },
      { hizmet: 'Danışmanlık', detay: 'Akademik danışmanlık ve süreç yönetimi', seans: 10 },
      { hizmet: 'Stratejist Desteği', detay: 'Başvuru stratejisi ve CV güçlendirme', seans: 6 },
      { hizmet: 'Essay Mentorluğu', detay: 'Kompozisyon yazım ve içerik geliştirme', seans: 15 },
      { hizmet: 'BoundLearn AI', detay: 'Yapay zeka proje mentorluk & platform desteği', seans: 25 },
      { hizmet: 'Klinik Psikolog Seansları', detay: 'Kişisel gelişim ve stres yönetimi (opsiyonel)', seans: '' },
    ],
    renderContent(data) {
      const subPkg = this.subPackages.find(s => s.key === data.subPackage) || this.subPackages[0]
      return `
<h2>ONEDU YURTDIŞI EĞİTİM DANIŞMANLIK HİZMET SÖZLEŞMESİ</h2>
${renderTaraflarBlock(data.ageVariant, data)}

<h3>2. SÖZLEŞMENİN KONUSU VE SÜRESİ</h3>
<p>İşbu sözleşmenin konusu; ONEDU tarafından sunulan ve Ivy League, Top 50 ve Oxbridge üniversitelerini hedefleyen en kapsamlı <strong>"Admit Premier"</strong> paketi çerçevesinde, öğrenciye yurt dışı eğitim danışmanlığı, stratejik planlama, essay mentorluğu ve yapay zeka proje desteği verilmesidir.</p>
<p><strong>Sözleşme Süresi:</strong> İşbu sözleşme, imza tarihinden itibaren seçilen alt paketin süresince (1, 2 veya 3 yıl) geçerlidir. Süre sonunda sözleşme kendiliğinden sona erer ve kullanılmamış haklar otomatik olarak düşer.</p>

<h3>3. PAKET SEÇİMİ VE HİZMET KAPSAMI</h3>
<p>Taraflar, aşağıdaki hizmet paketi ve süresi üzerinde mutabık kalmıştır:</p>
<table>
  <tr style="background:#fef3c7;"><td><strong>Seçilen Paket</strong></td><td><strong>${subPkg.label}</strong></td></tr>
  <tr><td>Kapsam</td><td>${buildKapsamText(data.services || this.defaultServices)}</td></tr>
</table>

${renderHizmetBlock(data.services || this.defaultServices)}

<h3>4. HİZMETİN KAPSAMI VE KULLANIM KOŞULLARI</h3>
<p><strong>4.1. BAŞVURU HAKKI:</strong> ONEDU, sözleşme süresi boyunca öğrencinin akademik profiline uygun olan üniversitelere başvuru sürecini yönetmeyi taahhüt eder. Başvuru sayısı ve hedef okullar, ONEDU danışmanları tarafından öğrencinin profili değerlendirilerek stratejik olarak belirlenir. "Sınırsız başvuru" ifadesi, ONEDU'nun onayladığı stratejik listedeki okullarla ve hedef ülkelerin koyduğu resmi başvuru sınırları çerçevesinde sınırlıdır.</p>
<p><strong>4.2. UZMAN SAAT KOTALARI:</strong> Seçilen pakete göre belirlenen Stratejist, Danışman ve Essay Mentor saatleri, öğrencinin ihtiyaçlarına göre planlanır. Kotaların aşılması durumunda ek saat ücreti talep edilir.</p>
<p><strong>4.3. BOUNDLEARN AI:</strong> Öğrencinin akademik profilini güçlendirecek teknik/sosyal yapay zeka projesi için 25 saatlik mentorluk ve platform desteği sağlanır.</p>

<h3>5. ÜCRET VE ÖDEME PLANI</h3>
${renderFiyatBlock(data.pricing)}
<p><strong>5.1. ÖDEME:</strong> Toplam hizmet bedeli, sözleşme tarihini takip eden en geç <strong>14 (on dört) gün</strong> içerisinde ONEDU banka hesaplarına ödenmelidir. Tarafların anlaştığı Taksitli Ödeme Planı mevcut ise ilk taksit bu süre içerisinde ödenmelidir.</p>
<p><strong>5.2. ÖDEME GECİKMESİ:</strong> Belirtilen süre içerisinde ödeme yapılmazsa ONEDU, hizmeti askıya alma ve/veya sözleşmeyi tek taraflı feshetme hakkını saklı tutar.</p>
<p><strong>5.3. EK MASRAFLAR:</strong> Okulların başvuru ücretleri, çeviri masrafları, vize harçları, konaklama ve uçak biletleri dahil değildir.</p>
${renderTaksitBlock(data.installments)}
${renderEkHizmetlerBlock(data.ekHizmetler)}

<h3>6. CAYMA, İPTAL VE İADE POLİTİKASI</h3>
<p>6.1. Admit Premier paketi; uzun vadeli stratejik planlama ve yüksek uzmanlık gerektiren bir hizmettir.</p>
<p>6.2. Aşağıdaki koşullardan herhangi birinin gerçekleşmesi halinde hizmet ifa edilmiş sayılır ve ücret iadesi yapılmaz: <strong>(a)</strong> Hedef Okul Listesinin öğrenciye sunulması, <strong>(b)</strong> İlk danışmanlık oturumunun tamamlanması, <strong>(c)</strong> Essay/SoP çalışmalarına başlanması.</p>
<p>6.3. Yukarıdaki koşullardan hiçbiri gerçekleşmeden yapılan iptallerde, sözleşme tarihinden itibaren 30 gün içindeki iptal talebi değerlendirilir. Yapılmış ödemeler iade edilmez.</p>

${renderBelgeYukumlulukBlock(data.ageVariant)}
${renderToplantiIptalBlock()}
${renderFikriMulkiyetBlock()}
${renderSorumlulukBlock('universite')}
${renderMucbirSebepBlock()}
${renderTebligatBlock(data.ageVariant)}
${renderKvkkBlock(data.ageVariant)}
${renderMahkemeBlock()}
${renderImzaBlock(data.ageVariant, data.contractId)}`
    },
  },

  // ━━━ ADMIT PLUS ━━━
  admit_plus: {
    key: 'admit_plus',
    label: 'Admit Plus',
    description: 'Okul adedi bazlı başvuru danışmanlığı paketi',
    subPackages: [],
    defaultServices: [
      { hizmet: 'Hedef Üniversite Listesi', detay: 'Akademik profile uygun stratejik başvuru listesi oluşturulması', seans: '' },
      { hizmet: 'Okul Başvuru Yönetimi', detay: 'Başvuru formlarının doldurulması ve evrakların sisteme yüklenmesi', seans: '' },
      { hizmet: 'Essay Geri Bildirimleri', detay: 'Öğrenci tarafından yazılan taslakların profesyonel gözle değerlendirilmesi', seans: '' },
      { hizmet: 'Stratejik Dokunuşlar', detay: 'CV düzenlemesi ve başvuru formlarının (CommonApp vb.) desteği', seans: '' },
      { hizmet: 'Vize Başvuru Desteği', detay: 'Vize evrak listesi, randevu alımı ve dosya hazırlığı rehberliği', seans: '' },
    ],
    renderContent(data) {
      const okulAdedi = data.extras?.okulAdedi || 4
      const birimFiyat = data.extras?.birimFiyat || 500
      return `
<h2>ONEDU YURTDIŞI EĞİTİM DANIŞMANLIK HİZMET SÖZLEŞMESİ</h2>
${renderTaraflarBlock(data.ageVariant, data)}

<h3>2. SÖZLEŞMENİN KONUSU VE SÜRESİ</h3>
<p>İşbu sözleşmenin konusu; ONEDU tarafından öğrenciye sunulan <strong>"Admit Plus"</strong> paketi kapsamında, belirlenen sayıda yurt dışı eğitim kurumuna başvuru danışmanlığı hizmetinin verilmesi ve karşılığında hizmet bedelinin ödenmesidir.</p>
<p><strong>Sözleşme Süresi:</strong> İşbu sözleşme, imza tarihinden itibaren <strong>12 (on iki) ay</strong> geçerlidir.</p>

<h3>3. BAŞVURU VE HİZMET KAPSAMI</h3>
<table>
  <tr style="background:#fef3c7;"><td><strong>Başvuru Yapılacak Okul Adedi</strong></td><td style="text-align:right;"><strong>${okulAdedi} Adet</strong></td></tr>
  <tr><td>Birim Fiyat (Okul Başına)</td><td style="text-align:right;">${formatMoney(birimFiyat)} ${data.pricing?.paraBirimi || 'USD'}</td></tr>
</table>
<p>ONEDU, bu paket kapsamında aşağıdaki hizmetleri sunmayı taahhüt eder:</p>
${renderHizmetBlock(data.services || this.defaultServices)}

<p><strong>KAPSAM DIŞI HİZMETLER VE SINIRLAMALAR:</strong> Aşağıdaki çalışmalar bu pakete <strong>DAHİL DEĞİLDİR:</strong></p>
<ol>
<li><strong>Portfolyo ve Sanatsal Çalışmalar:</strong> Mimarlık, Tasarım veya Güzel Sanatlar portfolyo hazırlığı.</li>
<li><strong>Kapsamlı Stratejik Danışmanlık (Mentörlük):</strong> Kariyer planlaması, CV güçlendirme stratejileri, ders dışı aktivite kurgusu veya uzun vadeli akademik yol haritası.</li>
<li><strong>İçerik Üretimi:</strong> Niyet Mektubu (SoP), Essay veya Referans Mektuplarının ONEDU tarafından yazılması. Sadece genel taslak şablonları paylaşılır.</li>
<li><strong>Burs ve Finansal Yardım:</strong> CSS Profile doldurulması veya detaylı burs stratejisi. Sadece otomatik/akademik burs başvuruları yapılır.</li>
</ol>

<h3>4. ÜCRET VE ÖDEME KOŞULLARI</h3>
${renderFiyatBlock(data.pricing)}
<p><strong>4.1. ÖDEME:</strong> Toplam hizmet bedeli, sözleşme tarihini takip eden en geç <strong>14 (on dört) gün</strong> içerisinde ödenmelidir. Taksitli ödeme planı mevcut ise ilk taksit bu süre içerisinde ödenmelidir.</p>
<p><strong>4.2. GECİKME:</strong> Belirtilen süre içerisinde ödeme yapılmazsa ONEDU, hizmeti askıya alma ve/veya sözleşmeyi tek taraflı feshetme hakkını saklı tutar.</p>
<p><strong>4.3. EK MASRAFLAR:</strong> Üniversite başvuru ücretleri, kargo ve çeviri masrafları Öğrenciye aittir.</p>
${renderTaksitBlock(data.installments)}
${renderEkHizmetlerBlock(data.ekHizmetler)}

<h3>5. CAYMA VE İADE POLİTİKASI</h3>
<p>5.1. Admit Plus paketi; bilgi birikimi ve mesaiye dayalı bir "Fikri Hizmet"tir.</p>
<p>5.2. Aşağıdaki koşullardan herhangi birinin gerçekleşmesi halinde hizmet ifa edilmiş sayılır ve ücret iadesi yapılmaz: <strong>(a)</strong> "Hedef Okul Listesi"nin sunulması, <strong>(b)</strong> İlk başvurunun yapılması, <strong>(c)</strong> Essay çalışmalarına başlanması.</p>
<p>5.3. Yukarıdaki koşullardan hiçbiri gerçekleşmeden yapılan iptallerde, sözleşme tarihinden itibaren 30 gün içindeki iptal talebi değerlendirilir. Yapılmış ödemeler iade edilmez.</p>

${renderBelgeYukumlulukBlock(data.ageVariant)}
${renderToplantiIptalBlock()}
${renderFikriMulkiyetBlock()}
${renderSorumlulukBlock('universite')}
${renderMucbirSebepBlock()}
${renderTebligatBlock(data.ageVariant)}
${renderKvkkBlock(data.ageVariant)}
${renderMahkemeBlock()}
${renderImzaBlock(data.ageVariant, data.contractId)}`
    },
  },

  // ━━━ ADMIT GRADUATE ━━━
  admit_graduate: {
    key: 'admit_graduate',
    label: 'Admit Graduate',
    description: 'Sınırsız başvuru ile yüksek lisans / doktora danışmanlık paketi',
    subPackages: [],
    defaultServices: [
      { hizmet: 'Sınırsız Üniversite Başvurusu', detay: 'Akademik profile uygun sınırsız sayıda üniversiteye başvuru', seans: '' },
      { hizmet: 'Danışmanlık', detay: 'Akademik danışmanlık ve süreç yönetimi', seans: 5 },
      { hizmet: 'Stratejist Desteği', detay: 'Başvuru stratejisi ve CV güçlendirme', seans: 4 },
      { hizmet: 'Essay Mentorluğu', detay: 'Kompozisyon yazım ve içerik geliştirme', seans: 5 },
      { hizmet: 'Vize Başvuru Desteği', detay: 'Vize evrak listesi, randevu alımı ve dosya hazırlığı rehberliği', seans: '' },
    ],
    renderContent(data) {
      return `
<h2>ONEDU YURTDIŞI EĞİTİM DANIŞMANLIK HİZMET SÖZLEŞMESİ</h2>
${renderTaraflarBlock(data.ageVariant, data)}

<h3>2. SÖZLEŞMENİN KONUSU VE SÜRESİ</h3>
<p>İşbu sözleşmenin konusu; ONEDU tarafından öğrenciye sunulan <strong>"Admit Graduate"</strong> paketi kapsamında, yurt dışı yüksek lisans ve/veya doktora programlarına stratejik başvuru danışmanlığı hizmetinin verilmesi ve karşılığında hizmet bedelinin ödenmesidir.</p>
<p><strong>Sözleşme Süresi:</strong> İşbu sözleşme, imza tarihinden itibaren <strong>12 (on iki) ay</strong> geçerlidir.</p>

<h3>3. HİZMETİN KAPSAMI</h3>
<p>ONEDU, bu paket kapsamında aşağıdaki hizmetleri sunmayı taahhüt eder:</p>
${renderHizmetBlock(data.services || this.defaultServices)}

<h3>4. BAŞVURU HAKKI VE KULLANIM KOŞULLARI</h3>
<p><strong>4.1. SINIRSIZ BAŞVURU:</strong> ONEDU, sözleşme süresi boyunca öğrencinin akademik profiline uygun olan üniversitelere sınırsız sayıda başvuru sürecini yönetmeyi taahhüt eder. "Sınırsız başvuru" ifadesi, ONEDU'nun onayladığı stratejik listedeki okullarla sınırlıdır.</p>
<p><strong>4.2.</strong> Başvuru sayısı ve hedef okullar, ONEDU danışmanları tarafından öğrencinin profili değerlendirilerek stratejik olarak belirlenir.</p>
<p><strong>4.3. EK MASRAFLAR:</strong> Üniversite başvuru ücretleri, kargo ve çeviri masrafları Öğrenciye aittir.</p>

<p><strong>KAPSAM DIŞI HİZMETLER:</strong> Aşağıdaki çalışmalar bu pakete <strong>DAHİL DEĞİLDİR:</strong></p>
<ol>
<li><strong>Portfolyo ve Sanatsal Çalışmalar:</strong> Mimarlık, Tasarım veya Güzel Sanatlar portfolyo hazırlığı.</li>
<li><strong>İçerik Üretimi:</strong> Niyet Mektubu (SoP), Essay veya Referans Mektuplarının ONEDU tarafından yazılması. Öğrencinin hazırladığı taslaklar üzerinde geri bildirim verilir.</li>
</ol>

<h3>5. ÜCRET VE ÖDEME KOŞULLARI</h3>
${renderFiyatBlock(data.pricing || { listeFiyati: 5500, netTutar: 5500, paraBirimi: 'USD' })}
<p><strong>5.1. ÖDEME:</strong> Toplam hizmet bedeli, sözleşme tarihini takip eden en geç <strong>14 (on dört) gün</strong> içerisinde ödenmelidir. Taksitli ödeme planı mevcut ise ilk taksit bu süre içerisinde ödenmelidir.</p>
<p><strong>5.2. GECİKME:</strong> Belirtilen süre içerisinde ödeme yapılmazsa ONEDU, hizmeti askıya alma ve/veya sözleşmeyi tek taraflı feshetme hakkını saklı tutar.</p>
<p><strong>5.3. EK MASRAFLAR:</strong> Üniversite başvuru ücretleri, kargo ve çeviri masrafları Öğrenciye aittir.</p>
${renderTaksitBlock(data.installments)}
${renderEkHizmetlerBlock(data.ekHizmetler)}

<h3>6. CAYMA VE İADE POLİTİKASI</h3>
<p>6.1. Admit Graduate paketi; bilgi birikimi ve mesaiye dayalı bir "Fikri Hizmet"tir.</p>
<p>6.2. Aşağıdaki koşullardan herhangi birinin gerçekleşmesi halinde hizmet ifa edilmiş sayılır ve ücret iadesi yapılmaz: <strong>(a)</strong> "Hedef Okul Listesi"nin sunulması, <strong>(b)</strong> İlk başvurunun yapılması, <strong>(c)</strong> Essay/SoP çalışmalarına başlanması.</p>
<p>6.3. Yukarıdaki koşullardan hiçbiri gerçekleşmeden yapılan iptallerde, sözleşme tarihinden itibaren 30 gün içindeki iptal talebi değerlendirilir. Yapılmış ödemeler iade edilmez.</p>

${renderBelgeYukumlulukBlock(data.ageVariant)}
${renderToplantiIptalBlock()}
${renderFikriMulkiyetBlock()}
${renderSorumlulukBlock('universite')}
${renderMucbirSebepBlock()}
${renderTebligatBlock(data.ageVariant)}
${renderKvkkBlock(data.ageVariant)}
${renderMahkemeBlock()}
${renderImzaBlock(data.ageVariant, data.contractId)}`
    },
  },

  // ━━━ ADMIT EUROPE ━━━
  admit_europe: {
    key: 'admit_europe',
    label: 'Admit Europe',
    description: 'Avrupa üniversitelerine başvuru danışmanlığı',
    subPackages: [
      { key: '1yil', label: 'Europe 1 Yıl', defaultPrice: 2500, kapsam: 'Maksimum 5 üniversiteye başvuru, akademik planlama, Motivation Letter düzenleme, evrak yükleme, kabul sonrası işlemler' },
      { key: '2yil', label: 'Europe 2 Yıl', defaultPrice: 5000, kapsam: 'Maksimum 5 üniversiteye başvuru, kapsamlı akademik planlama, Motivation Letter düzenleme, evrak yükleme, kabul sonrası işlemler, süreç takibi' },
    ],
    defaultServices: [
      { hizmet: 'Başvuru Kotası', detay: 'Maksimum 5 Adet üniversite başvurusu' },
      { hizmet: 'Akademik Planlama ve Liste', detay: 'Hollanda, İtalya, Almanya, Fransa vb. üniversite analizi' },
      { hizmet: 'Başvuru Yönetimi', detay: 'Form doldurma, Motivation Letter düzenleme, evrak yükleme' },
      { hizmet: 'Kabul Sonrası İşlemler', detay: 'Enrollment, konaklama/vize yönlendirme' },
    ],
    renderContent(data) {
      const subPkg = this.subPackages.find(s => s.key === data.subPackage) || this.subPackages[0]
      return `
<h2>ONEDU YURTDIŞI EĞİTİM DANIŞMANLIK HİZMET SÖZLEŞMESİ</h2>
${renderTaraflarBlock(data.ageVariant, data)}

<h3>2. SÖZLEŞMENİN KONUSU VE SÜRESİ</h3>
<p>2.1. İşbu sözleşmenin konusu; ONEDU tarafından sunulan <strong>"${subPkg.label}"</strong> paketi kapsamında, Öğrenci'nin Avrupa'daki üniversitelere (Lisans veya Yüksek Lisans) yerleştirilmesi için akademik danışmanlık ve başvuru yönetimi hizmetinin verilmesidir.</p>
<p>2.2. Sözleşmenin geçerlilik süresi, imza tarihinden itibaren <strong>${subPkg.key === '2yil' ? '2 (İki) Yıl' : '1 (Bir) Yıl'}</strong>dır.</p>

<h3>3. HİZMETİN KAPSAMI VE SINIRLARI</h3>
${renderHizmetBlock(data.services || this.defaultServices)}

<h3>4. KAPSAM DIŞI HALLER VE EK MASRAFLAR</h3>
<p>4.1. Başvuru Ücretleri, noter, apostil, yeminli tercüme ve kargo masrafları Öğrenci'ye aittir.</p>
<p>4.2. Vize harçları bu pakete dahil değildir.</p>
<p>4.3. Dil yeterlilik sınav ücretleri ve konaklama depozitoları kapsam dışıdır.</p>

<h3>5. ÜCRET VE ÖDEME KOŞULLARI</h3>
${renderFiyatBlock(data.pricing || { listeFiyati: subPkg.defaultPrice, netTutar: subPkg.defaultPrice, paraBirimi: 'USD' })}
<p><strong>5.1. ÖDEME:</strong> Toplam hizmet bedeli, sözleşme tarihini takip eden en geç <strong>14 (on dört) gün</strong> içerisinde ödenmelidir. Taksitli ödeme planı mevcut ise ilk taksit bu süre içerisinde ödenmelidir.</p>
<p><strong>5.2. GECİKME:</strong> Belirtilen süre içerisinde ödeme yapılmazsa ONEDU, hizmeti askıya alma ve/veya sözleşmeyi tek taraflı feshetme hakkını saklı tutar.</p>
<p><strong>5.3. EK MASRAFLAR:</strong> Başvuru ücretleri, noter, apostil, yeminli tercüme, kargo, vize harçları ve konaklama depozitoları Öğrenciye aittir.</p>
${renderTaksitBlock(data.installments)}
${renderEkHizmetlerBlock(data.ekHizmetler)}

<h3>6. CAYMA VE İADE POLİTİKASI</h3>
<p>6.1. "Hedef Okul Listesi" sunulduktan sonra hizmet ifa edilmiş sayılır ve ücret iadesi yapılmaz.</p>
<p>6.2. Kabul alınamaması ONEDU'nun sorumluluğunda değildir. Hizmet "Sonuç Garantisi" değil, "Süreç Yönetimi"ni kapsar.</p>
<p>6.3. Hizmet başlamadan yapılan iptallerde, sözleşme tarihinden itibaren 30 gün içindeki iptal talebi değerlendirilir. Yapılmış ödemeler iade edilmez.</p>

${renderBelgeYukumlulukBlock(data.ageVariant)}
${renderToplantiIptalBlock()}
${renderFikriMulkiyetBlock()}
${renderSorumlulukBlock('universite')}
${renderMucbirSebepBlock()}
${renderTebligatBlock(data.ageVariant)}
${renderKvkkBlock(data.ageVariant)}
${renderMahkemeBlock()}
${renderImzaBlock(data.ageVariant, data.contractId)}`
    },
  },

  // ━━━ ADMIT READY (Ücretsiz) ━━━
  admit_ready: {
    key: 'admit_ready',
    label: 'Admit Ready',
    description: 'Anlaşmalı kurumlara ücretsiz yerleştirme hizmeti',
    subPackages: [],
    defaultServices: [
      { hizmet: 'Bilgilendirme', detay: 'Yurtdışı eğitim olanakları, akademik planlama ve bölüm seçimi' },
      { hizmet: 'Başvuru Yönetimi', detay: 'Anlaşmalı eğitim kurumlarına başvuru süreçleri' },
      { hizmet: 'Genel Yönlendirme', detay: 'Başvuru takvimleri ve vize süreçleri' },
      { hizmet: 'Konaklama Başvuru Desteği', detay: 'Okul konaklama seçeneklerinin sunulması ve başvuru işlemleri' },
    ],
    renderContent(data) {
      return `
<h2>ONEDU YURTDIŞI EĞİTİM DANIŞMANLIK HİZMET SÖZLEŞMESİ</h2>
${renderTaraflarBlock(data.ageVariant, data)}

<h3>2. SÖZLEŞMENİN NİTELİĞİ VE PROGRAMIN ADI</h3>
<p>2.1. İşbu sözleşme kapsamında sunulan hizmetler, ONEDU tarafından <strong>"Admit Ready"</strong> adı altında sunulan <strong>ücretsiz danışmanlık paketi</strong> kapsamında yürütülmektedir.</p>
<p>2.2. Admit Ready; ONEDU'nun resmi temsilcisi olduğu anlaşmalı kurumlar için geçerli olan, genel bilgilendirme ve yönlendirme hizmetlerini kapsar.</p>

<h3>3. HİZMETİN KAPSAMI</h3>
${renderHizmetBlock(data.services || this.defaultServices)}
<p><strong>KAPSAM DIŞI:</strong> Portfolyo hazırlığı, Stratejik Danışmanlık, İçerik Üretimi, Burs stratejisi bu pakete dahil değildir. Bu talepler ONEDU'nun ücretli paketlerine (Premier, Flex, Plus) tabidir.</p>

<h3>4. ÜCRET VE MASRAFLAR</h3>
<p>4.1. Admit Ready programı kapsamında ONEDU, danışmanlık hizmeti için herhangi bir <strong>hizmet bedeli talep etmez</strong>.</p>
<p>4.2. Ancak okul başvuru ücretleri, vize harçları, okul taksitleri, seyahat ve konaklama giderleri Öğrenci/Veli'ye aittir.</p>

${renderBelgeYukumlulukBlock(data.ageVariant)}
${renderSorumlulukBlock('universite')}
${renderMucbirSebepBlock()}
${renderTebligatBlock(data.ageVariant)}
${renderKvkkBlock(data.ageVariant)}
${renderMahkemeBlock()}
${renderImzaBlock(data.ageVariant, data.contractId)}`
    },
  },

  // ━━━ FLEX ━━━
  flex: {
    key: 'flex',
    label: 'Flex',
    description: 'Oturum bazlı akademik gelişim ve strateji paketleri',
    subPackages: [
      { key: 'flex3', label: 'Flex 3: Keşif Paketi', defaultPrice: 1000, oturum: 3, sure: '3 Ay', kapsam: 'Akademik profil analizi, hedef belirleme, Psikolog görüşmesi ile yetkinlik analizi, kişiselleştirilmiş yol haritası' },
      { key: 'flex6', label: 'Flex 6: Strateji Paketi', defaultPrice: 1500, oturum: 6, sure: '6 Ay', kapsam: 'Flex 3 içeriği + zaman yönetimi, liderlik gelişimi, aktivite planlaması, 3 Saat Stratejist desteği' },
      { key: 'flex360', label: 'Flex 360: Dönüşüm Paketi', defaultPrice: 3500, oturum: 10, sure: '12 Ay', kapsam: 'Tam kapsamlı profil inşası, yıllık mentorluk, 5 Saat Stratejist, 2 Saat Essay Mentor' },
    ],
    defaultServices: [
      { hizmet: 'Akademik Profil Analizi', detay: 'Mevcut durum tespiti ve hedef belirleme', seans: '' },
      { hizmet: 'Stratejik Planlama', detay: 'Kısa ve uzun vadeli akademik yol haritası', seans: '' },
      { hizmet: 'Uzman Psikolog Görüşmesi', detay: 'Yetkinlik analizi ve kişisel gelişim', seans: '' },
    ],
    renderContent(data) {
      const subPkg = this.subPackages.find(s => s.key === data.subPackage) || this.subPackages[0]
      return `
<h2>ONEDU YURTDIŞI EĞİTİM DANIŞMANLIK HİZMET SÖZLEŞMESİ</h2>
${renderTaraflarBlock(data.ageVariant, data)}

<h3>2. SÖZLEŞMENİN KONUSU</h3>
<p>İşbu sözleşmenin konusu; ONEDU tarafından sunulan <strong>"Flex"</strong> serisi paketler kapsamında, öğrencinin akademik ve kişisel gelişimine yönelik analiz, strateji belirleme ve yol haritası oluşturma hizmetlerinin verilmesidir.</p>

<h3>3. PAKET SEÇİMİ VE HİZMET KAPSAMI</h3>
<table>
  <tr style="background:#fef3c7;"><td><strong>Seçilen Paket</strong></td><td><strong>${subPkg.label}</strong></td></tr>
  <tr><td>Oturum Sayısı</td><td>${subPkg.oturum} Oturum</td></tr>
  <tr><td>Kullanım Süresi</td><td>${subPkg.sure}</td></tr>
  <tr><td>Kapsam</td><td>${buildKapsamText(data.services || this.defaultServices)}</td></tr>
</table>

${renderHizmetBlock(data.services || this.defaultServices)}

<h3>4. HİZMETİN SINIRLARI VE KULLANIM KOŞULLARI</h3>
<p>4.1. Hizmet, seçilen paketteki oturum sayısı ve saat kotaları ile sınırlıdır.</p>
<p>4.2. Randevu iptal/erteleme talebi randevu saatinden en geç <strong>24 saat önce</strong> yapılmalıdır.</p>
<p>4.3. 24 saat öncesinde bildirim yapılmadan katılmayan randevuların oturum hakkı düşer.</p>
<p>4.4. Her paketin kullanım süresi belirlidir. Süre sonunda kullanılmayan oturum hakları otomatik silinir.</p>

<h3>5. ÜCRET VE ÖDEME PLANI</h3>
${renderFiyatBlock(data.pricing || { listeFiyati: subPkg.defaultPrice, netTutar: subPkg.defaultPrice, paraBirimi: 'USD' })}
<p><strong>5.1. ÖDEME:</strong> Toplam hizmet bedeli, sözleşme tarihini takip eden en geç <strong>14 (on dört) gün</strong> içerisinde ödenmelidir. Taksitli ödeme planı mevcut ise ilk taksit bu süre içerisinde ödenmelidir.</p>
<p><strong>5.2. GECİKME:</strong> Belirtilen süre içerisinde ödeme yapılmazsa ONEDU, hizmeti askıya alma ve/veya sözleşmeyi tek taraflı feshetme hakkını saklı tutar.</p>
${renderTaksitBlock(data.installments)}
${renderEkHizmetlerBlock(data.ekHizmetler)}

<h3>6. CAYMA VE İADE POLİTİKASI</h3>
<p>6.1. İlk oturum gerçekleştirildikten sonra hizmet ifa edilmiş kabul edilir, ücret iadesi yapılmaz.</p>
<p>6.2. Hizmet başlamadan yapılan iptallerde, sözleşme tarihinden itibaren 30 gün içindeki iptal talebi değerlendirilir. Yapılmış ödemeler iade edilmez.</p>

${renderBelgeYukumlulukBlock(data.ageVariant)}
${renderToplantiIptalBlock()}
${renderFikriMulkiyetBlock()}
${renderSorumlulukBlock('egitim_programi')}
${renderMucbirSebepBlock()}
${renderTebligatBlock(data.ageVariant)}
${renderKvkkBlock(data.ageVariant)}
${renderMahkemeBlock()}
${renderImzaBlock(data.ageVariant, data.contractId)}`
    },
  },

  // ━━━ BOUNDLEARN AI ━━━
  boundlearn_ai: {
    key: 'boundlearn_ai',
    label: 'BoundLearn AI',
    description: 'Çevrimiçi yapay zeka eğitim programı',
    subPackages: [],
    defaultServices: [
      { hizmet: 'Canlı Dersler', detay: 'Zoom / Google Meet üzerinden interaktif eğitim' },
      { hizmet: 'Dijital Materyaller', detay: 'Ders materyallerine tam erişim' },
      { hizmet: 'Proje Danışmanlığı', detay: 'Yapay zeka projesi mentorluk desteği' },
    ],
    renderContent(data) {
      return `
<h2>📄 BOUNDLEARN AI - ONLINE EĞİTİM HİZMET SÖZLEŞMESİ</h2>
${renderTaraflarBlock(data.ageVariant, data)}

<h3>2. SÖZLEŞMENİN KONUSU</h3>
<p>İşbu sözleşmenin konusu; ONEDU tarafından sunulan <strong>"Boundlearn AI"</strong> isimli çevrimiçi eğitim programına öğrencinin katılımı, erişim hakları, ödeme koşulları ve tarafların yükümlülüklerinin belirlenmesidir.</p>

<h3>3. PROGRAM BİLGİLERİ VE KAPSAM</h3>
<table>
  <tr><td><strong>Program Adı</strong></td><td>Boundlearn AI Online Eğitim Programı</td></tr>
  <tr><td><strong>Başlangıç Tarihi</strong></td><td>{{program_baslangic}}</td></tr>
  <tr><td><strong>Eğitim Platformu</strong></td><td>Zoom / Google Meet / Özel LMS</td></tr>
</table>
${renderHizmetBlock(data.services || this.defaultServices)}

<h3>4. ÜCRET VE ÖDEME PLANI</h3>
${renderFiyatBlock(data.pricing || { listeFiyati: 2990, netTutar: 2990, paraBirimi: 'USD' })}
<p><strong>4.1. ÖDEME:</strong> Toplam hizmet bedeli, sözleşme tarihini takip eden en geç <strong>14 (on dört) gün</strong> içerisinde ödenmelidir. Taksitli ödeme planı mevcut ise ilk taksit bu süre içerisinde ödenmelidir.</p>
<p><strong>4.2. GECİKME:</strong> Belirtilen süre içerisinde ödeme yapılmazsa kayıt silinir ve ONEDU hizmeti askıya alma hakkını saklı tutar.</p>
${renderTaksitBlock(data.installments)}
${renderEkHizmetlerBlock(data.ekHizmetler)}

<h3>5. İPTAL, CAYMA VE İADE</h3>
<p>5.1. Kontenjan ayrılması ve dijital lisanslamalar nedeniyle <strong>ödemelerin iadesi mümkün değildir.</strong></p>
<p>5.2. Program başladıktan sonra ayrılma veya katılmama durumunda ücret iadesi yapılmaz.</p>

<h3>6. TEKNİK GEREKSİNİMLER</h3>
<p>Bilgisayar, kamera, mikrofon ve kesintisiz internet bağlantısı Öğrenci'nin sorumluluğundadır.</p>

<h3>7. FİKRİ MÜLKİYET</h3>
<p>Tüm dersler, sunumlar, yazılımlar ve materyallerin fikri mülkiyet hakları Boundlearn AI'ya aittir. Kayıt, paylaşım ve kopyalama yasaktır.</p>

${renderBelgeYukumlulukBlock(data.ageVariant)}
${renderToplantiIptalBlock()}
${renderSorumlulukBlock('egitim_programi')}
${renderMucbirSebepBlock()}
${renderTebligatBlock(data.ageVariant)}
${renderKvkkBlock(data.ageVariant)}
${renderMahkemeBlock()}
${renderImzaBlock(data.ageVariant, data.contractId)}`
    },
  },

  // ━━━ STUDY ABROAD ━━━
  study_abroad: {
    key: 'study_abroad',
    label: 'Study Abroad',
    description: 'Dil Okulu, Yaz Okulu, Lise programları yerleştirme',
    subPackages: [
      { key: 'dil_okulu', label: 'Dil Okulu', kapsam: 'Yurt dışı dil eğitimi programı yerleştirme ve danışmanlık' },
      { key: 'yaz_okulu', label: 'Yaz Okulu', kapsam: 'Yurt dışı yaz okulu programı yerleştirme ve danışmanlık' },
      { key: 'lise', label: 'Lise', kapsam: 'Yurt dışı lise programı yerleştirme ve danışmanlık' },
    ],
    defaultServices: [
      { hizmet: 'Okul/Program Seçimi', detay: 'Talep ve bütçeye uygun seçeneklerin sunulması' },
      { hizmet: 'Kayıt ve Yerleştirme', detay: 'Kayıt, kabul ve konaklama işlemleri' },
      { hizmet: 'Vize Desteği', detay: 'Evrak listesi sunulması ve randevu alınması' },
      { hizmet: 'Ücret Transferi', detay: 'Program ücretinin tahsil edilerek ilgili okula transferi' },
    ],
    renderContent(data) {
      const subPkg = this.subPackages.find(s => s.key === data.subPackage) || this.subPackages[0]
      return `
<h2>ONEDU YURTDIŞI EĞİTİM DANIŞMANLIK HİZMET SÖZLEŞMESİ</h2>
${renderTaraflarBlock(data.ageVariant, data)}

<h3>2. SÖZLEŞMENİN KONUSU VE SÜRESİ</h3>
<p>İşbu sözleşmenin konusu; ONEDU tarafından Öğrenciye yurt dışındaki eğitim kurumlarında <strong>${subPkg.label}</strong> programı kapsamında uygun programın bulunması, kayıt işlemlerinin yapılması, vize danışmanlığı verilmesi ve konaklama organizasyonu gibi hizmetlerin sağlanmasıdır.</p>
<p><strong>Sözleşme Süresi:</strong> İşbu sözleşme, imza tarihinden itibaren <strong>12 (on iki) ay</strong> geçerlidir.</p>

<h3>3. HİZMETİN KAPSAMI</h3>
<table>
  <tr style="background:#fef3c7;"><td><strong>Program Türü</strong></td><td><strong>${subPkg.label}</strong></td></tr>
  <tr><td>Kapsam</td><td>${buildKapsamText(data.services || this.defaultServices)}</td></tr>
</table>
${renderHizmetBlock(data.services || this.defaultServices)}

<h3>4. ÜCRET VE ÖDEME KOŞULLARI</h3>
${renderFiyatBlock(data.pricing)}
${renderKayitUcretiBlock(data.extras?.kayitUcreti, data.extras?.kayitParaBirimi)}
${renderTaksitBlock(data.installments)}
${renderDogrudanOdemeBlock(data.dogrudanOdeme)}
${renderEkHizmetlerBlock(data.ekHizmetler)}
${renderAdminFeeBlock(data.adminFee)}

<h3>5. CAYMA, İPTAL VE İADE POLİTİKASI</h3>
<p>5.1. Kayıt ücreti, vize reddi dahil hiçbir koşulda iade edilmez.</p>
<p>5.2. Kalan ödeme yapıldıktan ve okul kaydı tamamlandıktan sonra hizmet ifa edilmiş sayılır.</p>
<p>5.3. Vize onaylandıktan sonra veya program başladıktan sonra yapılan cayma/iptal halinde ücret iadesi yapılmaz.</p>
<p>5.4. Program başlangıcından önce ve vize onayından önce yapılan iptallerde, kayıt ücreti hariç ödenen tutar eğitim kurumunun iade politikasına tabidir. ONEDU'nun kayıt ücreti hiçbir koşulda iade edilmez.</p>

${renderBelgeYukumlulukBlock(data.ageVariant)}
${renderSorumlulukBlock('egitim_kurumu')}
${renderMucbirSebepBlock()}
${renderTebligatBlock(data.ageVariant)}
${renderKvkkBlock(data.ageVariant)}
${renderMahkemeBlock()}
${renderImzaBlock(data.ageVariant, data.contractId)}`
    },
  },

  // ━━━ VİZE DANIŞMANLIK ━━━
  vize: {
    key: 'vize',
    label: 'Vize Danışmanlık',
    description: 'Vize başvuru süreç yönetimi',
    subPackages: [],
    defaultServices: [
      { hizmet: 'Durum Analizi', detay: 'Profil analizi ve vize stratejisi belirleme' },
      { hizmet: 'Evrak Listesi', detay: 'Konsolosluk taleplerine uygun kişiye özel evrak listesi' },
      { hizmet: 'Randevu Alımı', detay: 'Konsolosluk randevusu organizasyonu' },
      { hizmet: 'Dosya Hazırlığı', detay: 'Başvuru dosyasının hazırlanması ve kontrolü' },
    ],
    renderContent(data) {
      return `
<h2>ONEDU YURTDIŞI EĞİTİM DANIŞMANLIK HİZMET SÖZLEŞMESİ</h2>
${renderTaraflarBlock(data.ageVariant, data)}

<h3>2. SÖZLEŞMENİN KONUSU VE SÜRESİ</h3>
<p>İşbu sözleşmenin konusu; Danışan'ın talep ettiği ülke ve vize türüne ilişkin başvuru işlemlerinin ONEDU tarafından yönetilmesi, dosya hazırlığı, randevu alımı ve süreç takibi hizmetlerinin verilmesidir.</p>
<p><strong>Sözleşme Süresi:</strong> İşbu sözleşme, imza tarihinden itibaren <strong>6 (altı) ay</strong> geçerlidir.</p>

<h3>3. HİZMETİN KAPSAMI</h3>
${renderHizmetBlock(data.services || this.defaultServices)}

<h3>4. KAPSAM DIŞI MASRAFLAR</h3>
<p>Vize Harçları, Randevu Ücretleri, Sigorta Bedelleri ve Kargo Masrafları ONEDU'nun hizmet bedeline <strong>DAHİL DEĞİLDİR.</strong></p>

<h3>5. ÜCRET VE ÖDEME</h3>
${renderFiyatBlock(data.pricing || { listeFiyati: 500, netTutar: 500, paraBirimi: 'USD' })}
${renderTaksitBlock(data.installments)}
${renderEkHizmetlerBlock(data.ekHizmetler)}

<h3>6. SORUMLULUK SINIRI</h3>
<p>6.1. <strong>Vize Kararı:</strong> Vize onaylama veya reddetme yetkisi tamamen ilgili konsolosluğa aittir.</p>
<p>6.2. <strong>Vize Reddi:</strong> Vize reddedilmesi durumunda ONEDU'nun hizmeti eksiksiz ifa edilmiş sayılır, ücret iadesi yapılmaz.</p>

${renderVizeBelgeYukumlulukBlock(data.ageVariant)}
${renderSorumlulukBlock('vize')}
${renderMucbirSebepBlock()}
${renderTebligatBlock(data.ageVariant)}
${renderKvkkBlock(data.ageVariant)}
${renderMahkemeBlock()}
${renderImzaBlock(data.ageVariant, data.contractId)}`
    },
  },
}

// ─── Fields Definition (age-variant aware) ───────────────────────────────────

function getFieldsForVariant(ageVariant) {
  const base = [
    { key: 'tc_kimlik', label: 'T.C. Kimlik No', type: 'tc', required: true },
    { key: 'adres', label: 'Adres', type: 'textarea', required: true },
    { key: 'telefon', label: 'Telefon Numarası', type: 'phone', required: true },
    { key: 'eposta', label: 'E-Posta', type: 'email', required: true },
  ]
  if (ageVariant === '18-') {
    return [
      { key: 'tc_kimlik', label: 'Öğrenci T.C. Kimlik No', type: 'tc', required: true },
      { key: 'veli_adı', label: 'Veli Adı Soyadı', type: 'text', required: true },
      { key: 'veli_tc', label: 'Veli T.C. Kimlik No', type: 'tc', required: true },
      { key: 'adres', label: 'Adres', type: 'textarea', required: true },
      { key: 'telefon', label: 'Veli Telefon', type: 'phone', required: true },
      { key: 'eposta', label: 'Veli E-Posta', type: 'email', required: true },
    ]
  }
  return base
}

export { BANKA_BILGILERI }

// ─── Template Management ─────────────────────────────────────────────────────

export function getPackageTemplates() {
  // Return templates with any admin overrides merged
  const result = {}
  for (const [key, template] of Object.entries(PACKAGE_TEMPLATES)) {
    const override = templateStore.get(key)
    result[key] = {
      key: template.key,
      label: template.label,
      description: template.description,
      subPackages: template.subPackages || [],
      defaultServices: override?.services || template.defaultServices,
      defaultPricing: override?.pricing || null,
    }
  }
  return result
}

export function updatePackageTemplate(key, updates) {
  const existing = templateStore.get(key) || {}
  templateStore.set(key, { ...existing, ...updates })
}

export function getTemplate(key) {
  return PACKAGE_TEMPLATES[key] || null
}

// ─── HTML Rendering ──────────────────────────────────────────────────────────

export function renderContractHtml(packageKey, data) {
  const template = PACKAGE_TEMPLATES[packageKey]
  if (!template) return '<p>Şablon bulunamadı.</p>'
  return template.renderContent(data)
}

export function fillPlaceholders(html, values) {
  let result = html
  for (const [key, value] of Object.entries(values)) {
    result = result.replaceAll(`{{${key}}}`, value || '')
  }
  // Replace unfilled placeholders with a blank line for printing
  result = result.replace(
    /\{\{([^}]+)\}\}/g,
    '<span style="display:inline-block; border-bottom:1px solid #000; width:min(100%, 200px); color:transparent; font-size:14px; line-height:1.2;">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span>'
  )
  return result
}

export { PACKAGE_TEMPLATES, getFieldsForVariant, ONEDU_INFO }
