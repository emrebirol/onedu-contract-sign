// pages/index.js — Admin Dashboard
// Full contract management with enhanced send modal
import { useState, useEffect, useCallback } from 'react'
import Head from 'next/head'
import { downloadPremiumPDF } from '../lib/pdfUtils'

// Ek Hizmetler Kataloğu (ONEDU Price List 2025-2026)
const EK_HIZMET_KATALOGU = [
  { hizmet: 'Counseling (Saatlik)', fiyat: 250, detay: 'Akademik danışmanlık oturumu', seansBazli: true },
  { hizmet: 'Essay Mentor (Saatlik)', fiyat: 250, detay: 'Bire bir essay mentorluk oturumu', seansBazli: true },
  { hizmet: 'Psikolojik Destek (Saatlik)', fiyat: 250, detay: 'Klinik psikolog oturumu', seansBazli: true },
  { hizmet: 'Strategist (Saatlik)', fiyat: 350, detay: 'Eğitim stratejisti oturumu', seansBazli: true },
  { hizmet: 'Senior Counselor (Saatlik)', fiyat: 750, detay: 'Kıdemli danışman oturumu', seansBazli: true },
  { hizmet: 'Oxbridge Kabul Direktörü (Saatlik)', fiyat: 1250, detay: 'Oxbridge kabul uzmanı oturumu', seansBazli: true },
  { hizmet: 'BoundLearn AI Program', fiyat: 2990, detay: 'Yapay zeka araştırma projesi programı', seansBazli: false },
  { hizmet: 'CSS / IDOC Danışmanlığı', fiyat: 1000, detay: 'Finansal yardım ve burs başvuru desteği', seansBazli: false },
]

function timeAgo(dateStr) {
  if (!dateStr) return '—'
  const diff = Date.now() - new Date(dateStr)
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'az önce'
  if (mins < 60) return `${mins}dk önce`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}sa önce`
  return `${Math.floor(hrs / 24)}g önce`
}

function StatusBadge({ status }) {
  const map = {
    pending: { cls: 'status-pending', label: 'Beklemede' },
    signed: { cls: 'status-signed', label: 'İmzalandı' },
    expired: { cls: 'status-expired', label: 'Süresi Doldu' },
  }
  const { cls, label } = map[status] || map.pending
  return <span className={`status-badge ${cls}`}>● {label}</span>
}

// ─── PDF Generation (premium shared engine from lib/pdfUtils.js) ─────────────
async function downloadContractPDF(contract) {
  const html = contract.finalHtml || contract.templateHtml || ''
  await downloadPremiumPDF(contract, html, contract.signatureData)
}

// ─── Send Modal (Multi-step) ─────────────────────────────────────────────────
function SendModal({ onClose, onSent }) {
  const [page, setPage] = useState('form') // form | services | pricing | sent
  const [templates, setTemplates] = useState({})
  const [form, setForm] = useState({
    studentName: '',
    studentEmail: '',
    packageKey: '',
    subPackage: '',
    ageVariant: '18+',
    danismanAdi: '',
    message: '',
    expiresInDays: 30,
  })
  const [services, setServices] = useState([])
  const [pricing, setPricing] = useState({ listeFiyati: 0, indirimTutari: 0, netTutar: 0, paraBirimi: 'USD' })
  const PARA_BIRIMLERI = ['USD', 'EUR', 'GBP', 'CAD', 'TRY']
  const [installments, setInstallments] = useState([])
  const [extras, setExtras] = useState({ psikolog_seans: '', kayitUcreti: 500, kayitParaBirimi: 'USD' })
  const [ekHizmetler, setEkHizmetler] = useState([])
  const [adminFee, setAdminFee] = useState({ enabled: false, tutar: 500, paraBirimi: 'USD' })
  const [dogrudanOdeme, setDogrudanOdeme] = useState({ enabled: false })
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  useEffect(() => {
    fetch('/api/templates').then(r => r.json()).then(data => {
      setTemplates(data)
      const keys = Object.keys(data)
      if (keys.length > 0) {
        setForm(f => ({ ...f, packageKey: keys[0] }))
        setServices(data[keys[0]]?.defaultServices || [])
      }
    })
  }, [])

  // Update services/pricing when package changes
  useEffect(() => {
    const tmpl = templates[form.packageKey]
    if (tmpl) {
      setServices(tmpl.defaultServices || [])
      setPricing(p => ({ ...p, listeFiyati: 0, netTutar: 0 }))
      if (tmpl.subPackages?.length > 0) {
        const sub = tmpl.subPackages.find(s => s.key === form.subPackage) || tmpl.subPackages[0]
        setForm(f => ({ ...f, subPackage: form.subPackage || sub.key }))
      }
    }
  }, [form.packageKey, templates])

  useEffect(() => {
    const tmpl = templates[form.packageKey]
    if (tmpl?.subPackages?.length) {
      const sub = tmpl.subPackages.find(s => s.key === form.subPackage)
      if (sub) {
        setPricing(p => ({ ...p, listeFiyati: 0, netTutar: 0 }))
      }
    }
  }, [form.subPackage, templates, form.packageKey])

  // Auto-calc net price
  useEffect(() => {
    setPricing(p => ({ ...p, netTutar: Math.max(0, (p.listeFiyati || 0) - (p.indirimTutari || 0)) }))
  }, [pricing.listeFiyati, pricing.indirimTutari])

  const addService = () => setServices(s => [...s, { hizmet: '', detay: '', seans: '' }])
  const removeService = (i) => setServices(s => s.filter((_, idx) => idx !== i))
  const updateService = (i, field, val) => setServices(s => s.map((sv, idx) => idx === i ? { ...sv, [field]: val } : sv))

  const addInstallment = () => setInstallments(inst => [...inst, { tarih: '', tutar: 0, paraBirimi: 'USD' }])
  const removeInstallment = (i) => setInstallments(inst => inst.filter((_, idx) => idx !== i))
  const updateInstallment = (i, field, val) => setInstallments(inst => inst.map((item, idx) => idx === i ? { ...item, [field]: val } : item))

  const addEkHizmet = () => setEkHizmetler(e => [...e, { hizmet: '', detay: '', fiyat: 0, seans: '', indirim: 0 }])
  const removeEkHizmet = (i) => setEkHizmetler(e => e.filter((_, idx) => idx !== i))
  const updateEkHizmet = (i, field, val) => setEkHizmetler(e => e.map((item, idx) => idx === i ? { ...item, [field]: val } : item))

  const submitContract = async () => {
    if (!form.studentName || !form.studentEmail) { alert('Ad ve e-posta gerekli.'); return }
    if (!form.danismanAdi) { alert('Danışman adı gerekli.'); return }
    // Taksit validasyonu
    const filledInst = installments.filter(i => i.tarih && i.tutar)
    if (filledInst.length > 0) {
      const taksitToplam = filledInst.reduce((s, i) => s + (i.tutar || 0), 0)
      if (Math.abs(taksitToplam - pricing.netTutar) > 1) {
        alert(`Taksit toplamı (${taksitToplam.toLocaleString('tr-TR')} ${pricing.paraBirimi || 'USD'}) net tutarla (${pricing.netTutar.toLocaleString('tr-TR')} ${pricing.paraBirimi || 'USD'}) eşleşmiyor. Lütfen tüm taksitleri girin.`)
        return
      }
      const emptyDates = filledInst.filter(i => !i.tarih)
      if (emptyDates.length > 0) { alert('Tüm taksit tarihlerini doldurun.'); return }
    }
    setLoading(true)
    try {
      const res = await fetch('/api/send-contract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-auth': 'OneduAdmin2026*' },
        body: JSON.stringify({
          ...form,
          services: services.filter(s => s.hizmet),
          pricing,
          installments: filledInst,
          extras,
          ekHizmetler: ekHizmetler.filter(e => e.hizmet),
          adminFee: isStudyAbroad && adminFee.enabled ? adminFee : null,
          dogrudanOdeme: isStudyAbroad && dogrudanOdeme.enabled ? dogrudanOdeme : null,
          danismanAdi: form.danismanAdi,
        }),
      })
      const data = await res.json()
      if (res.ok) { setResult(data); setPage('sent'); onSent?.() }
      else alert(data.error || 'Hata oluştu')
    } catch { alert('Bağlantı hatası') }
    finally { setLoading(false) }
  }

  const currentTemplate = templates[form.packageKey]
  const hasSubPackages = currentTemplate?.subPackages?.length > 0
  const isStudyAbroad = form.packageKey === 'study_abroad'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(5,8,16,0.85)', backdropFilter: 'blur(8px)' }}>
      <div className="glass-card rounded-2xl w-full max-w-2xl animate-slide-up"
        style={{ boxShadow: '0 24px 64px rgba(0,0,0,0.6)', maxHeight: '92vh', overflowY: 'auto' }}>

        {/* ── Sent ── */}
        {page === 'sent' ? (
          <div className="p-8 text-center space-y-4">
            <div className="text-5xl">✅</div>
            <h3 className="font-display text-xl text-white">Sözleşme Hazır!</h3>
            <p className="text-sm text-gray-400 font-body">Aşağıdaki linki <strong className="text-gold-400">{form.studentName}</strong> ile paylaşın.</p>
            <div className="glass-card rounded-xl p-4 mt-4">
              <p className="text-xs text-gray-500 mb-2 font-body">📋 İmzalama Linki</p>
              <p className="text-sm font-mono text-gold-400 break-all select-all">{result?.signingLink}</p>
            </div>
            <button onClick={() => { navigator.clipboard.writeText(result?.signingLink || ''); }} 
              className="btn-primary w-full text-base py-3 flex items-center justify-center gap-2">
              📋 Linki Kopyala
            </button>
            <button onClick={onClose} className="btn-ghost w-full text-sm">Kapat</button>
          </div>

        /* ── Services + Pricing + Installments ── */
        ) : page === 'services' ? (
          <>
            <div className="p-5 border-b border-white/5 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg text-white">Hizmetler, Fiyat & Taksit</h2>
                <p className="text-xs text-gray-400 mt-0.5 font-body">{currentTemplate?.label} — {form.ageVariant === '18-' ? '18 Yaş Altı (Veli)' : '18+ (Öğrenci)'}</p>
              </div>
              <button onClick={onClose} className="btn-ghost text-lg w-9 h-9 p-0 flex items-center justify-center">×</button>
            </div>
            <div className="p-5 space-y-5">

              {/* Services */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-300 font-body">📋 Hizmet Kalemleri</label>
                  <div>
                    <button onClick={() => setServices(templates[form.packageKey]?.defaultServices ? JSON.parse(JSON.stringify(templates[form.packageKey].defaultServices)) : [])} className="btn-ghost text-xs py-1 px-2 text-yellow-500 mr-2">↺ Varsayılanları Yükle</button>
                    <button onClick={addService} className="btn-ghost text-xs py-1 px-2">+ Ekle</button>
                  </div>
                </div>
                {/* Column Headers */}
                <div className="flex gap-2 items-center mb-1 px-1">
                  <span className="flex-[2] text-xs text-gray-500 font-body">Hizmet</span>
                  <span className="flex-[3] text-xs text-gray-500 font-body">Detay</span>
                  <span className="w-20 text-xs text-gray-500 font-body text-center">Seans</span>
                  <span className="w-8"></span>
                </div>
                <div className="space-y-2">
                  {services.map((s, i) => (
                    <div key={i} className="flex gap-2 items-center">
                      <input className="input-field flex-[2] text-sm" style={{minWidth:'100px'}} placeholder="Hizmet adı" value={s.hizmet}
                        onChange={e => updateService(i, 'hizmet', e.target.value)} />
                      <input className="input-field flex-[3] text-sm" style={{minWidth:'140px'}} placeholder="Detay" value={s.detay}
                        onChange={e => updateService(i, 'detay', e.target.value)} />
                      <input className="input-field w-20 text-sm text-center" type="number" min="0" placeholder="—"
                        value={s.seans || ''}
                        onChange={e => updateService(i, 'seans', e.target.value ? Number(e.target.value) : '')} />
                      <button onClick={() => removeService(i)} className="text-red-400 hover:text-red-300 text-sm w-8 text-center">✕</button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Admit Plus: Okul Adedi */}
              {form.packageKey === 'admit_plus' && (
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2 font-body">🏫 Başvuru Detayı</label>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1 font-body">Okul Adedi</label>
                    <input className="input-field text-sm" type="number" min="1"
                      value={extras.okulAdedi || 4}
                      onChange={e => {
                        const adet = Number(e.target.value) || 1
                        const birim = extras.birimFiyat || 500
                        setExtras(ex => ({ ...ex, okulAdedi: adet }))
                        setPricing(p => ({ ...p, listeFiyati: adet * birim, netTutar: (adet * birim) - (p.indirimTutari || 0) }))
                      }} />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1 font-body">Birim Fiyat (Okul Başına)</label>
                    <input className="input-field text-sm" type="number" min="0"
                      value={extras.birimFiyat || 500}
                      onChange={e => {
                        const birim = Number(e.target.value) || 0
                        const adet = extras.okulAdedi || 4
                        setExtras(ex => ({ ...ex, birimFiyat: birim }))
                        setPricing(p => ({ ...p, listeFiyati: adet * birim, netTutar: (adet * birim) - (p.indirimTutari || 0) }))
                      }} />
                  </div>
                </div>
                <p className="text-xs text-gray-500 font-body mt-1">Toplam: {(extras.okulAdedi || 4)} okul × {(extras.birimFiyat || 500)} USD = <strong className="text-gold-400">{((extras.okulAdedi || 4) * (extras.birimFiyat || 500)).toLocaleString('tr-TR')} USD</strong></p>
              </div>
              )}

              {/* Pricing */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-300 font-body">💰 Fiyatlandırma</label>
                  <select className="input-field text-sm w-24 py-1" value={pricing.paraBirimi || 'USD'}
                    onChange={e => setPricing(p => ({ ...p, paraBirimi: e.target.value }))}>
                    {PARA_BIRIMLERI.map(pb => <option key={pb} value={pb} style={{ background: '#080D1A' }}>{pb}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1 font-body">Liste Fiyatı</label>
                    <input className="input-field text-sm" type="number" value={pricing.listeFiyati}
                      onFocus={e => e.target.select()}
                      onChange={e => setPricing(p => ({ ...p, listeFiyati: Number(e.target.value) }))} />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1 font-body">İndirim ({pricing.paraBirimi || 'USD'})</label>
                    <input className="input-field text-sm" type="number" value={pricing.indirimTutari}
                      onFocus={e => e.target.select()}
                      onChange={e => setPricing(p => ({ ...p, indirimTutari: Number(e.target.value) }))} />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1 font-body">Net Tutar</label>
                    <div className="input-field text-sm flex items-center font-bold" style={{ color: '#22c55e' }}>
                      {pricing.netTutar?.toLocaleString('tr-TR')} {pricing.paraBirimi || 'USD'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Ek Hizmetler — Catalog Dropdown */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-300 font-body">🎯 Ek Hizmetler <span className="text-xs text-gray-500">(opsiyonel)</span></label>
                  <button onClick={addEkHizmet} className="btn-ghost text-xs py-1 px-2">+ Ekle</button>
                </div>
                {ekHizmetler.length > 0 && (
                  <div className="space-y-2">
                    {/* Grid header */}
                    <div style={{display:'grid', gridTemplateColumns:'1fr 70px 90px 90px 32px', gap:'8px', padding:'0 4px'}}>
                      <span className="text-xs text-gray-500 font-body">Hizmet</span>
                      <span className="text-xs text-gray-500 font-body text-center">Seans</span>
                      <span className="text-xs text-gray-500 font-body text-center">Ücret</span>
                      <span className="text-xs text-gray-500 font-body text-center">İndirim</span>
                      <span></span>
                    </div>
                    {ekHizmetler.map((e, i) => (
                      <div key={i} style={{display:'grid', gridTemplateColumns:'1fr 70px 90px 90px 32px', gap:'8px', alignItems:'center'}}>
                        <select className="input-field text-sm" style={{width:'100%', minWidth:0}} value={e.hizmet}
                          onChange={ev => {
                            const val = ev.target.value
                            const selected = EK_HIZMET_KATALOGU.find(k => k.hizmet === val)
                            setEkHizmetler(prev => prev.map((item, idx) => idx === i ? {
                              ...item,
                              hizmet: val,
                              ...(selected ? { fiyat: selected.fiyat, detay: selected.detay, seansBazli: selected.seansBazli } : {})
                            } : item))
                          }}>
                          <option value="" style={{background:'#080D1A'}}>— Hizmet Seçin —</option>
                          {EK_HIZMET_KATALOGU.map(k => (
                            <option key={k.hizmet} value={k.hizmet} style={{background:'#080D1A'}}>{k.hizmet} — ${k.fiyat}</option>
                          ))}
                        </select>
                        <input className="input-field text-sm text-center" style={{width:'100%'}} type="number" min="0" placeholder="—"
                          value={e.seans || ''}
                          onChange={ev => updateEkHizmet(i, 'seans', ev.target.value ? Number(ev.target.value) : '')} />
                        <input className="input-field text-sm text-center" style={{width:'100%'}} type="number" min="0" placeholder="Ücret"
                          value={e.fiyat || ''}
                          onChange={ev => updateEkHizmet(i, 'fiyat', Number(ev.target.value))} />
                        <input className="input-field text-sm text-center" style={{width:'100%'}} type="number" min="0" placeholder="İndirim"
                          value={e.indirim || ''}
                          onChange={ev => updateEkHizmet(i, 'indirim', Number(ev.target.value))} />
                        <button onClick={() => removeEkHizmet(i)} className="text-red-400 hover:text-red-300 text-sm text-center">✕</button>
                      </div>
                    ))}
                    {(() => {
                      const ekToplam = ekHizmetler.reduce((s, e) => s + ((e.fiyat || 0) - (e.indirim || 0)), 0)
                      return ekToplam > 0 ? (
                        <div className="text-xs font-body p-2 rounded text-gold-400 bg-yellow-500/10">
                          Ek Hizmet Toplamı: {ekToplam.toLocaleString('tr-TR')} USD
                        </div>
                      ) : null
                    })()}
                  </div>
                )}
              </div>

              {/* Admin Fee (sadece study_abroad) */}
              {isStudyAbroad && (
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <label className="text-sm font-medium text-gray-300 font-body">🏛️ Administration Fee</label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" checked={adminFee.enabled}
                      onChange={e => setAdminFee(af => ({ ...af, enabled: e.target.checked }))}
                      className="w-4 h-4 rounded" />
                    <span className="text-xs text-gray-400 font-body">İrlanda / Schengen</span>
                  </label>
                </div>
                {adminFee.enabled && (
                  <input className="input-field text-sm w-32" type="number" value={adminFee.tutar}
                    onChange={e => setAdminFee(af => ({ ...af, tutar: Number(e.target.value) }))} />
                )}
              </div>
              )}

              {/* Doğrudan Ödeme (sadece study_abroad) */}
              {isStudyAbroad && (
              <div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={dogrudanOdeme.enabled}
                    onChange={e => setDogrudanOdeme(d => ({ ...d, enabled: e.target.checked }))}
                    className="w-4 h-4 rounded" />
                  <span className="text-sm font-medium text-gray-300 font-body">🏫 Öğrenci kalan tutarı okula ödeyecek</span>
                </label>
                <p className="text-xs text-gray-500 font-body mt-1 ml-6">Bu seçenek işaretlenirse sözleşmeye ek madde eklenir</p>
              </div>
              )}

              {/* Kayıt Ücreti (study_abroad) */}
              {isStudyAbroad && (
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2 font-body">💳 Kayıt Ücreti</label>
                <div className="flex gap-2">
                  <input className="input-field text-sm w-28" type="number" value={extras.kayitUcreti}
                    onChange={e => setExtras(ex => ({ ...ex, kayitUcreti: Number(e.target.value) }))} />
                  <select className="input-field text-sm w-24" value={extras.kayitParaBirimi}
                    onChange={e => setExtras(ex => ({ ...ex, kayitParaBirimi: e.target.value }))}>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                    <option value="CAD">CAD</option>
                  </select>
                </div>
              </div>
              )}

              {/* Installments */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-300 font-body">📅 Taksit Planı</label>
                  <button onClick={addInstallment} className="btn-ghost text-xs py-1 px-2">+ Taksit Ekle</button>
                </div>
                {installments.length === 0 ? (
                  <p className="text-xs text-gray-600 font-body">Taksit planı eklenmedi (tek ödeme)</p>
                ) : (
                  <div className="space-y-2">
                    {installments.map((inst, i) => (
                      <div key={i} className="flex gap-2 items-center">
                        <span className="text-xs text-gray-500 w-16 font-body">{i + 1}. Taksit</span>
                        <input className="input-field flex-1 text-sm" type="date" value={inst.tarih}
                          onChange={e => updateInstallment(i, 'tarih', e.target.value)} />
                        <input className="input-field w-28 text-sm" type="number" placeholder="Tutar" value={inst.tutar || ''}
                          onFocus={e => e.target.select()}
                          onChange={e => updateInstallment(i, 'tutar', Number(e.target.value))} />
                        <span className="text-xs text-gray-400">{pricing.paraBirimi || 'USD'}</span>
                        <button onClick={() => removeInstallment(i)} className="text-red-400 hover:text-red-300 text-sm px-2">✕</button>
                      </div>
                    ))}
                    {installments.length > 0 && (() => {
                      const toplam = installments.reduce((s, i) => s + (i.tutar || 0), 0)
                      const match = Math.abs(toplam - pricing.netTutar) <= 1
                      return (
                        <div className={`text-xs font-body p-2 rounded ${match ? 'text-green-400 bg-green-500/10' : 'text-red-400 bg-red-500/10'}`}>
                          Taksit Toplamı: {toplam.toLocaleString('tr-TR')} {pricing.paraBirimi || 'USD'} {match ? '✓ Eşleşiyor' : `≠ Net Tutar (${pricing.netTutar?.toLocaleString('tr-TR')} ${pricing.paraBirimi || 'USD'})`}
                        </div>
                      )
                    })()}
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-3">
                <button onClick={() => setPage('form')} className="btn-ghost flex-1">← Geri</button>
                <button onClick={submitContract} disabled={loading} className="btn-primary flex-1 flex items-center justify-center gap-2">
                  {loading ? <><span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin inline-block" /> Gönderiliyor...</> : '📤 Sözleşmeyi Gönder'}
                </button>
              </div>
            </div>
          </>

        /* ── Main Form ── */
        ) : (
          <>
            <div className="p-5 border-b border-white/5 flex items-center justify-between">
              <div>
                <h2 className="font-display text-xl text-white">Sözleşme Gönder</h2>
                <p className="text-sm text-gray-400 mt-0.5 font-body">Paket, yaş grubu ve bilgileri seçin</p>
              </div>
              <button onClick={onClose} className="btn-ghost text-lg w-9 h-9 p-0 flex items-center justify-center">×</button>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5 font-body">Öğrenci Ad Soyadı *</label>
                  <input className="input-field" placeholder="Ahmet Yılmaz" required
                    value={form.studentName} onChange={e => setForm({ ...form, studentName: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5 font-body">E-posta *</label>
                  <input className="input-field" type="email" placeholder="ornek@email.com" required
                    value={form.studentEmail} onChange={e => setForm({ ...form, studentEmail: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1.5 font-body">Danışman Adı *</label>
                <input className="input-field" placeholder="Danışmanın adı soyadı" required
                  value={form.danismanAdi} onChange={e => setForm({ ...form, danismanAdi: e.target.value })} />
              </div>

              {/* Package Selection */}
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1.5 font-body">Paket Türü *</label>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(templates).map(([key, t]) => (
                    <button key={key} onClick={() => setForm({ ...form, packageKey: key, subPackage: '' })}
                      className={`p-3 rounded-xl text-left transition-all font-body text-sm border ${form.packageKey === key
                        ? 'border-yellow-500/50 bg-yellow-500/10'
                        : 'border-white/5 bg-white/[0.02] hover:border-white/10'}`}>
                      <div className="font-medium text-white text-sm">{t.label}</div>
                      <div className="text-xs text-gray-500 mt-0.5">{t.description}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Sub-package */}
              {hasSubPackages && (
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5 font-body">Alt Paket Seçimi *</label>
                  <div className="grid grid-cols-3 gap-2">
                    {currentTemplate.subPackages.map(sub => (
                      <button key={sub.key} onClick={() => setForm({ ...form, subPackage: sub.key })}
                        className={`p-2.5 rounded-lg text-left transition-all text-sm font-body border ${form.subPackage === sub.key
                          ? 'border-yellow-500/50 bg-yellow-500/10'
                          : 'border-white/5 bg-white/[0.02] hover:border-white/10'}`}>
                        <div className="font-medium text-white text-xs">{sub.label}</div>
                        {sub.defaultPrice > 0 && <div className="text-xs text-gray-500 mt-0.5">${sub.defaultPrice?.toLocaleString()} USD</div>}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Age Variant */}
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1.5 font-body">Yaş Grubu *</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { key: '18+', label: '18+ (Öğrenci Sözleşmesi)', icon: '🎓' },
                    { key: '18-', label: '18 Yaş Altı (Veli Sözleşmesi)', icon: '👨‍👩‍👧' },
                  ].map(opt => (
                    <button key={opt.key} onClick={() => setForm({ ...form, ageVariant: opt.key })}
                      className={`p-3 rounded-xl text-left transition-all font-body text-sm border ${form.ageVariant === opt.key
                        ? 'border-yellow-500/50 bg-yellow-500/10'
                        : 'border-white/5 bg-white/[0.02] hover:border-white/10'}`}>
                      <span className="mr-2">{opt.icon}</span>{opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5 font-body">Link Geçerlilik</label>
                  <select className="input-field" value={form.expiresInDays}
                    onChange={e => setForm({ ...form, expiresInDays: Number(e.target.value) })}>
                    {[7, 14, 30, 60].map(d => <option key={d} value={d} style={{ background: '#080D1A' }}>{d} gün</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5 font-body">Mesaj (opsiyonel)</label>
                  <input className="input-field" placeholder="Not..." value={form.message}
                    onChange={e => setForm({ ...form, message: e.target.value })} />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={onClose} className="btn-ghost flex-1">İptal</button>
                <button onClick={() => { if (!form.studentName || !form.studentEmail) { alert('Ad ve e-posta gerekli.'); return } setPage('services') }}
                  className="btn-primary flex-1">Devam: Hizmet & Fiyat →</button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

// ─── Renew Dialog ────────────────────────────────────────────────────────────
function RenewDialog({ contract, onClose, onRenewed }) {
  const [days, setDays] = useState(30)
  const [loading, setLoading] = useState(false)

  const handleRenew = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/contract/${contract.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-admin-auth': 'OneduAdmin2026*' },
        body: JSON.stringify({ action: 'renew', expiresInDays: days }),
      })
      if (res.ok) { onRenewed?.(); onClose() }
      else { const d = await res.json(); alert(d.error || 'Hata oluştu') }
    } catch { alert('Bağlantı hatası') }
    finally { setLoading(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(5,8,16,0.85)', backdropFilter: 'blur(8px)' }}>
      <div className="glass-card rounded-2xl w-full max-w-sm animate-slide-up p-6"
        style={{ boxShadow: '0 24px 64px rgba(0,0,0,0.6)' }}>
        <div className="text-center mb-5">
          <div className="text-4xl mb-3">🔄</div>
          <h3 className="font-display text-lg text-white">Sözleşmeyi Yenile</h3>
          <p className="text-sm text-gray-400 font-body mt-1">
            <strong className="text-gold-400">{contract.studentName}</strong> için yeni süre belirleyin
          </p>
        </div>
        <div className="mb-5">
          <label className="block text-xs font-medium text-gray-400 mb-1.5 font-body">Yeni Geçerlilik Süresi</label>
          <select className="input-field w-full" value={days}
            onChange={e => setDays(Number(e.target.value))}>
            {[7, 14, 30, 60, 90].map(d => <option key={d} value={d} style={{ background: '#080D1A' }}>{d} gün</option>)}
          </select>
        </div>
        <div className="flex gap-3">
          <button onClick={onClose} className="btn-ghost flex-1">İptal</button>
          <button onClick={handleRenew} disabled={loading}
            className="btn-primary flex-1 flex items-center justify-center gap-2">
            {loading ? <><span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin inline-block" /> Yenileniyor...</> : '🔄 Yenile'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Edit Modal ──────────────────────────────────────────────────────────────
function EditModal({ contract, onClose, onSaved }) {
  const [templates, setTemplates] = useState({})
  const [services, setServices] = useState(contract.services || [])
  const [pricing, setPricing] = useState(contract.pricing || { listeFiyati: 0, indirimTutari: 0, netTutar: 0, paraBirimi: 'USD' })
  const PARA_BIRIMLERI = ['USD', 'EUR', 'GBP', 'CAD', 'TRY']
  const [installments, setInstallments] = useState(contract.installments || [])
  const [ekHizmetler, setEkHizmetler] = useState(contract.ekHizmetler || [])
  const [adminFee, setAdminFee] = useState(contract.adminFee || { enabled: false, tutar: 500, paraBirimi: 'USD' })
  const [dogrudanOdeme, setDogrudanOdeme] = useState(contract.dogrudanOdeme || { enabled: false })
  const [extras, setExtras] = useState(contract.extras || {})
  const [danismanAdi, setDanismanAdi] = useState(contract.danismanAdi || '')
  const [message, setMessage] = useState(contract.message || '')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch('/api/templates').then(r => r.json()).then(setTemplates)
  }, [])

  // Auto-calc net price
  useEffect(() => {
    setPricing(p => ({ ...p, netTutar: Math.max(0, (p.listeFiyati || 0) - (p.indirimTutari || 0)) }))
  }, [pricing.listeFiyati, pricing.indirimTutari])

  const addService = () => setServices(s => [...s, { hizmet: '', detay: '', seans: '' }])
  const removeService = (i) => setServices(s => s.filter((_, idx) => idx !== i))
  const updateService = (i, field, val) => setServices(s => s.map((sv, idx) => idx === i ? { ...sv, [field]: val } : sv))

  const addInstallment = () => setInstallments(inst => [...inst, { tarih: '', tutar: 0, paraBirimi: pricing.paraBirimi || 'USD' }])
  const removeInstallment = (i) => setInstallments(inst => inst.filter((_, idx) => idx !== i))
  const updateInstallment = (i, field, val) => setInstallments(inst => inst.map((item, idx) => idx === i ? { ...item, [field]: val } : item))

  const addEkHizmet = () => setEkHizmetler(e => [...e, { hizmet: '', detay: '', fiyat: 0, seans: '', indirim: 0 }])
  const removeEkHizmet = (i) => setEkHizmetler(e => e.filter((_, idx) => idx !== i))
  const updateEkHizmet = (i, field, val) => setEkHizmetler(e => e.map((item, idx) => idx === i ? { ...item, [field]: val } : item))

  const isStudyAbroad = contract.packageKey === 'study_abroad'

  const handleSave = async () => {
    const filledInst = installments.filter(i => i.tarih && i.tutar)
    if (filledInst.length > 0) {
      const taksitToplam = filledInst.reduce((s, i) => s + (i.tutar || 0), 0)
      if (Math.abs(taksitToplam - pricing.netTutar) > 1) {
        alert(`Taksit toplamı (${taksitToplam.toLocaleString('tr-TR')} ${pricing.paraBirimi || 'USD'}) net tutarla (${pricing.netTutar.toLocaleString('tr-TR')} ${pricing.paraBirimi || 'USD'}) eşleşmiyor.`)
        return
      }
    }
    setLoading(true)
    try {
      const res = await fetch(`/api/contract/${contract.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-admin-auth': 'OneduAdmin2026*' },
        body: JSON.stringify({
          action: 'edit',
          services: services.filter(s => s.hizmet),
          pricing,
          installments: filledInst,
          ekHizmetler: ekHizmetler.filter(e => e.hizmet),
          adminFee: isStudyAbroad && adminFee.enabled ? adminFee : null,
          dogrudanOdeme: isStudyAbroad && dogrudanOdeme.enabled ? dogrudanOdeme : null,
          extras,
          danismanAdi,
          message,
        }),
      })
      if (res.ok) { onSaved?.(); onClose() }
      else { const d = await res.json(); alert(d.error || 'Hata oluştu') }
    } catch { alert('Bağlantı hatası') }
    finally { setLoading(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(5,8,16,0.85)', backdropFilter: 'blur(8px)' }}>
      <div className="glass-card rounded-2xl w-full max-w-2xl animate-slide-up"
        style={{ boxShadow: '0 24px 64px rgba(0,0,0,0.6)', maxHeight: '92vh', overflowY: 'auto' }}>
        <div className="p-5 border-b border-white/5 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg text-white">✏️ Sözleşmeyi Düzenle</h2>
            <p className="text-xs text-gray-400 mt-0.5 font-body">
              <strong className="text-gold-400">{contract.studentName}</strong> — {contract.contractLabel}
            </p>
          </div>
          <button onClick={onClose} className="btn-ghost text-lg w-9 h-9 p-0 flex items-center justify-center">×</button>
        </div>
        <div className="p-5 space-y-5">
          {/* Danışman & Mesaj */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1 font-body">Danışman Adı</label>
              <input className="input-field text-sm" value={danismanAdi} onChange={e => setDanismanAdi(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1 font-body">Mesaj (opsiyonel)</label>
              <input className="input-field text-sm" value={message} onChange={e => setMessage(e.target.value)} />
            </div>
          </div>

          {/* Services */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-gray-300 font-body">📋 Hizmet Kalemleri</label>
              <div>
                <button onClick={() => setServices(templates[contract.packageKey]?.defaultServices ? JSON.parse(JSON.stringify(templates[contract.packageKey].defaultServices)) : [])} className="btn-ghost text-xs py-1 px-2 text-yellow-500 mr-2">↺ Varsayılanlar</button>
                <button onClick={addService} className="btn-ghost text-xs py-1 px-2">+ Ekle</button>
              </div>
            </div>
            <div className="flex gap-2 items-center mb-1 px-1">
              <span className="flex-[2] text-xs text-gray-500 font-body">Hizmet</span>
              <span className="flex-[3] text-xs text-gray-500 font-body">Detay</span>
              <span className="w-20 text-xs text-gray-500 font-body text-center">Seans</span>
              <span className="w-8"></span>
            </div>
            <div className="space-y-2">
              {services.map((s, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <input className="input-field flex-[2] text-sm" style={{minWidth:'100px'}} placeholder="Hizmet adı" value={s.hizmet}
                    onChange={e => updateService(i, 'hizmet', e.target.value)} />
                  <input className="input-field flex-[3] text-sm" style={{minWidth:'140px'}} placeholder="Detay" value={s.detay}
                    onChange={e => updateService(i, 'detay', e.target.value)} />
                  <input className="input-field w-20 text-sm text-center" type="number" min="0" placeholder="—"
                    value={s.seans || ''}
                    onChange={e => updateService(i, 'seans', e.target.value ? Number(e.target.value) : '')} />
                  <button onClick={() => removeService(i)} className="text-red-400 hover:text-red-300 text-sm w-8 text-center">✕</button>
                </div>
              ))}
            </div>
          </div>

          {/* Pricing */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-gray-300 font-body">💰 Fiyatlandırma</label>
              <select className="input-field text-sm w-24 py-1" value={pricing.paraBirimi || 'USD'}
                onChange={e => setPricing(p => ({ ...p, paraBirimi: e.target.value }))}>
                {PARA_BIRIMLERI.map(pb => <option key={pb} value={pb} style={{ background: '#080D1A' }}>{pb}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1 font-body">Liste Fiyatı</label>
                <input className="input-field text-sm" type="number" value={pricing.listeFiyati}
                  onFocus={e => e.target.select()}
                  onChange={e => setPricing(p => ({ ...p, listeFiyati: Number(e.target.value) }))} />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1 font-body">İndirim ({pricing.paraBirimi || 'USD'})</label>
                <input className="input-field text-sm" type="number" value={pricing.indirimTutari}
                  onFocus={e => e.target.select()}
                  onChange={e => setPricing(p => ({ ...p, indirimTutari: Number(e.target.value) }))} />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1 font-body">Net Tutar</label>
                <div className="input-field text-sm flex items-center font-bold" style={{ color: '#22c55e' }}>
                  {pricing.netTutar?.toLocaleString('tr-TR')} {pricing.paraBirimi || 'USD'}
                </div>
              </div>
            </div>
          </div>

          {/* Ek Hizmetler */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-gray-300 font-body">🎯 Ek Hizmetler</label>
              <button onClick={addEkHizmet} className="btn-ghost text-xs py-1 px-2">+ Ekle</button>
            </div>
            {ekHizmetler.length > 0 && (
              <div className="space-y-2">
                <div style={{display:'grid', gridTemplateColumns:'1fr 70px 90px 90px 32px', gap:'8px', padding:'0 4px'}}>
                  <span className="text-xs text-gray-500 font-body">Hizmet</span>
                  <span className="text-xs text-gray-500 font-body text-center">Seans</span>
                  <span className="text-xs text-gray-500 font-body text-center">Ücret</span>
                  <span className="text-xs text-gray-500 font-body text-center">İndirim</span>
                  <span></span>
                </div>
                {ekHizmetler.map((e, i) => (
                  <div key={i} style={{display:'grid', gridTemplateColumns:'1fr 70px 90px 90px 32px', gap:'8px', alignItems:'center'}}>
                    <select className="input-field text-sm" style={{width:'100%', minWidth:0}} value={e.hizmet}
                      onChange={ev => {
                        const val = ev.target.value
                        const selected = EK_HIZMET_KATALOGU.find(k => k.hizmet === val)
                        setEkHizmetler(prev => prev.map((item, idx) => idx === i ? {
                          ...item, hizmet: val,
                          ...(selected ? { fiyat: selected.fiyat, detay: selected.detay } : {})
                        } : item))
                      }}>
                      <option value="" style={{background:'#080D1A'}}>— Seçin —</option>
                      {EK_HIZMET_KATALOGU.map(k => (
                        <option key={k.hizmet} value={k.hizmet} style={{background:'#080D1A'}}>{k.hizmet} — ${k.fiyat}</option>
                      ))}
                    </select>
                    <input className="input-field text-sm text-center" style={{width:'100%'}} type="number" min="0" placeholder="—"
                      value={e.seans || ''} onChange={ev => updateEkHizmet(i, 'seans', ev.target.value ? Number(ev.target.value) : '')} />
                    <input className="input-field text-sm text-center" style={{width:'100%'}} type="number" min="0" placeholder="Ücret"
                      value={e.fiyat || ''} onChange={ev => updateEkHizmet(i, 'fiyat', Number(ev.target.value))} />
                    <input className="input-field text-sm text-center" style={{width:'100%'}} type="number" min="0" placeholder="İndirim"
                      value={e.indirim || ''} onChange={ev => updateEkHizmet(i, 'indirim', Number(ev.target.value))} />
                    <button onClick={() => removeEkHizmet(i)} className="text-red-400 hover:text-red-300 text-sm text-center">✕</button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Admin Fee & Doğrudan Ödeme (study_abroad) */}
          {isStudyAbroad && (
            <>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={adminFee.enabled}
                    onChange={e => setAdminFee(af => ({ ...af, enabled: e.target.checked }))}
                    className="w-4 h-4 rounded" />
                  <span className="text-sm text-gray-300 font-body">🏛️ Administration Fee</span>
                </label>
                {adminFee.enabled && (
                  <input className="input-field text-sm w-28" type="number" value={adminFee.tutar}
                    onChange={e => setAdminFee(af => ({ ...af, tutar: Number(e.target.value) }))} />
                )}
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={dogrudanOdeme.enabled}
                  onChange={e => setDogrudanOdeme(d => ({ ...d, enabled: e.target.checked }))}
                  className="w-4 h-4 rounded" />
                <span className="text-sm text-gray-300 font-body">🏫 Öğrenci kalan tutarı okula ödeyecek</span>
              </label>
            </>
          )}

          {/* Installments */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-gray-300 font-body">📅 Taksit Planı</label>
              <button onClick={addInstallment} className="btn-ghost text-xs py-1 px-2">+ Taksit Ekle</button>
            </div>
            {installments.length === 0 ? (
              <p className="text-xs text-gray-600 font-body">Taksit planı yok (tek ödeme)</p>
            ) : (
              <div className="space-y-2">
                {installments.map((inst, i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <span className="text-xs text-gray-500 w-16 font-body">{i + 1}. Taksit</span>
                    <input className="input-field flex-1 text-sm" type="date" value={inst.tarih}
                      onChange={e => updateInstallment(i, 'tarih', e.target.value)} />
                    <input className="input-field w-28 text-sm" type="number" placeholder="Tutar" value={inst.tutar || ''}
                      onFocus={e => e.target.select()}
                      onChange={e => updateInstallment(i, 'tutar', Number(e.target.value))} />
                    <span className="text-xs text-gray-400">{pricing.paraBirimi || 'USD'}</span>
                    <button onClick={() => removeInstallment(i)} className="text-red-400 hover:text-red-300 text-sm px-2">✕</button>
                  </div>
                ))}
                {(() => {
                  const toplam = installments.reduce((s, i) => s + (i.tutar || 0), 0)
                  const match = Math.abs(toplam - pricing.netTutar) <= 1
                  return (
                    <div className={`text-xs font-body p-2 rounded ${match ? 'text-green-400 bg-green-500/10' : 'text-red-400 bg-red-500/10'}`}>
                      Taksit Toplamı: {toplam.toLocaleString('tr-TR')} {pricing.paraBirimi || 'USD'} {match ? '✓ Eşleşiyor' : `≠ Net Tutar (${pricing.netTutar?.toLocaleString('tr-TR')} ${pricing.paraBirimi || 'USD'})`}
                    </div>
                  )
                })()}
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-3">
            <button onClick={onClose} className="btn-ghost flex-1">İptal</button>
            <button onClick={handleSave} disabled={loading} className="btn-primary flex-1 flex items-center justify-center gap-2">
              {loading ? <><span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin inline-block" /> Kaydediliyor...</> : '💾 Kaydet'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Contract Row ────────────────────────────────────────────────────────────
function getRemainingTime(expiresAt) {
  if (!expiresAt) return { text: '—', urgent: false }
  const now = new Date()
  const exp = new Date(expiresAt)
  const diffMs = exp - now
  if (diffMs <= 0) return { text: 'Süresi doldu', urgent: true }
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  const diffHours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  if (diffDays > 0) return { text: `${diffDays}g ${diffHours}sa`, urgent: diffDays <= 3 }
  return { text: `${diffHours}sa`, urgent: true }
}

function ContractRow({ contract, onCopy, onDownload, onDelete, onUpdate, onRenew, onEdit }) {
  const remaining = contract.status === 'pending' ? getRemainingTime(contract.expiresAt) : null
  return (
    <tr className="border-b border-white/5 hover:bg-white/[0.02] transition-colors group">
      <td className="py-3.5 px-4">
        <div className="flex flex-col">
          <span className="text-sm font-medium text-white font-body">{contract.studentName}</span>
          <span className="text-xs text-gray-500 font-body">{contract.studentEmail}</span>
        </div>
      </td>
      <td className="py-3.5 px-4">
        <span className="text-sm text-gray-300 font-body">{contract.contractLabel}</span>
        {contract.ageVariant === '18-' && <span className="ml-1.5 text-xs text-blue-400">(Veli)</span>}
      </td>
      <td className="py-3.5 px-4">
        <span className="text-xs text-gray-400 font-body">{contract.danismanAdi || '—'}</span>
      </td>
      <td className="py-3.5 px-4"><StatusBadge status={contract.status} /></td>
      <td className="py-3.5 px-4">
        <span className="text-xs text-gray-500 font-mono">{timeAgo(contract.createdAt)}</span>
      </td>
      <td className="py-3.5 px-4">
        {contract.status === 'pending' && remaining ? (
          <span className={`text-xs font-mono ${remaining.urgent ? 'text-red-400 font-medium' : 'text-yellow-400'}`}>
            ⏳ {remaining.text}
          </span>
        ) : contract.status === 'signed' ? (
          <span className="text-xs text-green-400 font-mono">✓ İmzalandı</span>
        ) : (
          <span className="text-xs text-gray-600 font-mono">—</span>
        )}
      </td>
      <td className="py-3.5 px-4">
        <div className="flex gap-1.5">
          <button onClick={() => onCopy(contract.id)} className="btn-ghost text-xs py-1 px-2" title="Link kopyala">🔗</button>
          {contract.status === 'signed' && (
            <button onClick={() => onDownload(contract)} className="btn-ghost text-xs py-1 px-2" title="PDF indir">📥</button>
          )}
          {contract.status !== 'signed' && (
            <button onClick={() => onEdit(contract)} className="btn-ghost text-xs py-1 px-2 text-blue-400 hover:text-blue-300" title="Düzenle">✏️</button>
          )}
          {contract.status === 'expired' && (
            <button onClick={() => onRenew(contract)} className="btn-ghost text-xs py-1 px-2 text-yellow-400 hover:text-yellow-300" title="Yenile">🔄</button>
          )}
          {contract.status === 'pending' && (
            <button onClick={async () => {
              if (confirm(`"${contract.studentName}" sözleşmesini fiziki olarak imzalandı olarak işaretlemek istiyor musunuz?`)) {
                await onUpdate(contract.id, { status: 'signed' })
              }
            }} className="btn-ghost text-xs py-1 px-2 text-green-400 hover:text-green-300" title="Fiziki İmzalandı İşaretle">✍️</button>
          )}
          <a href={`/sign/${contract.id}?preview=1`} target="_blank" className="btn-ghost text-xs py-1 px-2 inline-flex items-center" style={{ textDecoration: 'none' }}>👁</a>
          <button onClick={() => {
            if (confirm(`"${contract.studentName}" sözleşmesini silmek istediğinize emin misiniz?`)) onDelete(contract.id)
          }} className="btn-ghost text-xs py-1 px-2 text-red-400 hover:text-red-300" title="Sil">🗑️</button>
        </div>
      </td>
    </tr>
  )
}

// ─── Main Dashboard ──────────────────────────────────────────────────────────
export default function AdminDashboard() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [passwordInput, setPasswordInput] = useState('')
  const [contracts, setContracts] = useState([])
  const [tab, setTab] = useState('Tümü')
  const [showModal, setShowModal] = useState(false)
  const [copied, setCopied] = useState(null)
  const [downloading, setDownloading] = useState(null)
  const [loading, setLoading] = useState(true)
  const [renewContract, setRenewContract] = useState(null)
  const [editContract, setEditContract] = useState(null)

  const TABS = ['Tümü', 'Beklemede', 'İmzalandı', 'Süresi Dolmuş']

  useEffect(() => {
    if (typeof window !== 'undefined' && sessionStorage.getItem('onedu_admin_auth') === 'true') {
      setIsAuthenticated(true)
    }
  }, [])

  const fetchContracts = useCallback(async () => {
    try {
      const res = await fetch('/api/contracts', { headers: { 'x-admin-auth': 'OneduAdmin2026*' } })
      const data = await res.json()
      setContracts(data)
    } catch { } finally { setLoading(false) }
  }, [])

  useEffect(() => {
    if (!isAuthenticated) return
    fetchContracts()
    const interval = setInterval(fetchContracts, 10000)
    return () => clearInterval(interval)
  }, [fetchContracts, isAuthenticated])

  const copyLink = async (id) => {
    await navigator.clipboard.writeText(`${window.location.origin}/sign/${id}`)
    setCopied(id)
    setTimeout(() => setCopied(null), 2000)
  }

  const handleDownload = async (contract) => {
    setDownloading(contract.id)
    try { await downloadContractPDF(contract) }
    catch (e) { console.error(e); alert('PDF oluşturulamadı.') }
    finally { setDownloading(null) }
  }

  const filtered = contracts.filter(c => {
    if (tab === 'Beklemede') return c.status === 'pending'
    if (tab === 'İmzalandı') return c.status === 'signed'
    if (tab === 'Süresi Dolmuş') return c.status === 'expired'
    return true
  })

  const stats = {
    total: contracts.length,
    pending: contracts.filter(c => c.status === 'pending').length,
    signed: contracts.filter(c => c.status === 'signed').length,
    expired: contracts.filter(c => c.status === 'expired').length,
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#050810]">
        <div className="glass-card p-8 rounded-2xl w-full max-w-sm text-center">
          <img src="/onedu-logo.png" alt="Onedu" className="mx-auto mb-6" style={{ height: '48px', objectFit: 'contain' }} />
          <h2 className="font-display text-xl text-white mb-6">Yönetici Girişi</h2>
          <input 
            type="password" 
            placeholder="Şifre" 
            className="input-field w-full mb-4 text-center"
            value={passwordInput}
            onChange={e => setPasswordInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                if (passwordInput === 'OneduAdmin2026*') {
                  sessionStorage.setItem('onedu_admin_auth', 'true')
                  setIsAuthenticated(true)
                } else alert('Hatalı şifre')
              }
            }}
          />
          <button 
            onClick={() => {
              if (passwordInput === 'OneduAdmin2026*') {
                sessionStorage.setItem('onedu_admin_auth', 'true')
                setIsAuthenticated(true)
              } else alert('Hatalı şifre')
            }} 
            className="btn-primary w-full py-2">
            Giriş Yap
          </button>
        </div>
      </div>
    )
  }

  return (
    <>
      <Head>
        <title>ONEDU — Sözleşme Yönetimi</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,400&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
      </Head>

      <div className="min-h-screen noise-bg" style={{ background: '#050810' }}>
        <div className="fixed inset-0 pointer-events-none z-0">
          <div style={{ position: 'absolute', top: '10%', left: '20%', width: '40vw', height: '40vw', background: 'radial-gradient(circle, rgba(212,168,83,0.04) 0%, transparent 70%)', borderRadius: '50%' }} />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #D4A853, #B8902A)' }}>📄</div>
                <h1 className="font-display text-2xl" style={{ color: '#F0D080' }}>Sözleşme Yönetimi</h1>
              </div>
              <p className="text-sm text-gray-500 font-body ml-11">ONEDU Eğitim Danışmanlığı</p>
            </div>
            <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2"><span>+</span> Sözleşme Gönder</button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            {[
              { label: 'Toplam', value: stats.total, icon: '📋' },
              { label: 'Beklemede', value: stats.pending, icon: '⏳' },
              { label: 'İmzalandı', value: stats.signed, icon: '✅' },
              { label: 'Süresi Dolmuş', value: stats.expired, icon: '⌛' },
            ].map(s => (
              <div key={s.label} className="glass-card rounded-xl p-3 sm:p-4 flex items-center gap-3">
                <div className="text-xl">{s.icon}</div>
                <div>
                  <div className="text-xl font-display text-white">{s.value}</div>
                  <div className="text-xs text-gray-500 font-body">{s.label}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Table */}
          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="flex gap-1 p-3 border-b border-white/5 overflow-x-auto">
              {TABS.map(t => (
                <button key={t} onClick={() => setTab(t)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-body transition-all whitespace-nowrap ${tab === t ? 'text-yellow-400 font-medium' : 'text-gray-500 hover:text-gray-300'}`}
                  style={tab === t ? { background: 'rgba(212,168,83,0.1)' } : {}}>
                  {t}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="p-16 text-center">
                <div className="w-6 h-6 border-2 border-gold-500 border-t-transparent rounded-full animate-spin mx-auto mb-3 inline-block" />
                <p className="text-sm text-gray-500 font-body">Yükleniyor...</p>
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-16 text-center">
                <div className="text-4xl mb-3">📭</div>
                <p className="text-sm text-gray-500 font-body">
                  {tab === 'Tümü' ? 'Henüz sözleşme gönderilmedi.' : 'Bu kategoride sözleşme yok.'}
                </p>
                {tab === 'Tümü' && <button onClick={() => setShowModal(true)} className="btn-primary mt-4 text-sm">İlk sözleşmeyi gönder</button>}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-white/5">
                      {['Kişi', 'Paket', 'Danışman', 'Durum', 'Gönderilme', 'Kalan Süre', 'İşlem'].map(h => (
                        <th key={h} className="text-left py-3 px-4 text-xs font-medium text-gray-500 font-body uppercase tracking-wider whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map(c => <ContractRow key={c.id} contract={c} onCopy={copyLink} onDownload={handleDownload}
                      onRenew={(contract) => setRenewContract(contract)}
                      onEdit={(contract) => setEditContract(contract)}
                      onUpdate={async (id, updates) => {
                        try {
                          await fetch(`/api/contract/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'x-admin-auth': 'OneduAdmin2026*' }, body: JSON.stringify(updates) })
                          fetchContracts()
                        } catch { alert('Güncelleme hatası') }
                      }}
                      onDelete={async (id) => {
                        try {
                          await fetch(`/api/contract/${id}`, { method: 'DELETE', headers: { 'x-admin-auth': 'OneduAdmin2026*' } })
                          fetchContracts()
                        } catch { alert('Silme hatası') }
                      }} />)}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {copied && (
          <div className="fixed bottom-6 right-6 glass-card rounded-xl px-4 py-2.5 text-sm text-green-400 font-body animate-fade-in">✓ Link kopyalandı</div>
        )}
      </div>

      {showModal && <SendModal onClose={() => setShowModal(false)} onSent={() => { setShowModal(false); fetchContracts() }} />}
      {renewContract && <RenewDialog contract={renewContract} onClose={() => setRenewContract(null)} onRenewed={() => fetchContracts()} />}
      {editContract && <EditModal contract={editContract} onClose={() => setEditContract(null)} onSaved={() => fetchContracts()} />}
    </>
  )
}
