// pages/sign/[id].js — Student/Parent Signing Page
// 4-step flow: Review → Fill Fields → Sign → Done (Download PDF)
import { useState, useRef, useEffect, useCallback } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { downloadPremiumPDF } from '../../lib/pdfUtils'

const BANKS = [
  { banka: 'VakıfBank', color: '#00205B', hesapAdi: 'ONEDU YURTDISI EGITIM DANISMANLIGI LIMITED SIRKETI', hesaplar: [
    { doviz: 'TRY', iban: 'TR89 0001 5001 5800 7321 2751 97' },
    { doviz: 'USD', iban: 'TR65 0001 5001 5804 8022 9484 07' },
    { doviz: 'EUR', iban: 'TR34 0001 5001 5804 8022 9483 83' },
    { doviz: 'GBP', iban: 'TR48 0001 5001 5804 8023 1780 21' },
    { doviz: 'CAD', iban: 'TR80 0001 5001 5804 8023 1780 27' },
  ]},
  { banka: 'Akbank', color: '#E30613', hesapAdi: 'ONEDU YURTDISI EGITIM DANISMANLIGI LIMITED SIRKETI', hesaplar: [
    { doviz: 'USD', iban: 'TR54 0004 6010 2400 1000 1131 50' },
    { doviz: 'EUR', iban: 'TR04 0004 6010 2403 6000 1131 51' },
    { doviz: 'GBP', iban: 'TR77 0004 6010 2400 3000 1131 53' },
    { doviz: 'CAD', iban: 'TR35 0004 6010 2401 1000 1131 52' },
  ]},
  { banka: 'Garanti BBVA', color: '#00854A', hesapAdi: 'ONEDU YURTDISI EGITIM DANISMANLIGI LIMITED SIRKETI', hesaplar: [
    { doviz: 'USD', iban: 'TR67 0006 2000 1240 0009 0734 39' },
    { doviz: 'EUR', iban: 'TR40 0006 2000 1240 0009 0734 40' },
    { doviz: 'GBP', iban: 'TR13 0006 2000 1240 0009 0734 41' },
    { doviz: 'CAD', iban: 'TR83 0006 2000 1240 0009 0734 42' },
  ]},
  { banka: 'Yapı Kredi', color: '#003DA5', hesapAdi: 'ONEDU YURTDISI EGITIM DANISMANLIGI LIMITED SIRKETI', hesaplar: [
    { doviz: 'USD', iban: 'TR29 0006 7010 0000 0038 4181 72' },
    { doviz: 'EUR', iban: 'TR78 0006 7010 0000 0038 4206 85' },
    { doviz: 'GBP', iban: 'TR62 0006 7010 0000 0038 4146 68' },
    { doviz: 'CAD', iban: 'TR70 0006 7010 0000 0038 4154 94' },
  ]},
  { banka: 'İş Bankası', color: '#1E3A8A', hesapAdi: 'ONEDU YURTDISI EGITIM DANISMANLIGI LIMITED SIRKETI', hesaplar: [
    { doviz: 'USD', iban: 'TR07 0006 4000 0021 2950 1372 17' },
    { doviz: 'EUR', iban: 'TR93 0006 4000 0021 2950 1372 21' },
    { doviz: 'GBP', iban: 'TR76 0006 4000 0021 2950 1372 36' },
    { doviz: 'CAD', iban: 'TR62 0006 4000 0021 2950 1391 37' },
  ]},
  { banka: 'Ziraat Bankası', color: '#C8102E', hesapAdi: 'ONEDU YURTDISI EGITIM DANISMANLIGI LIMITED SIRKETI', hesaplar: [
    { doviz: 'USD', iban: 'TR59 0001 0026 9496 5272 1850 02' },
    { doviz: 'EUR', iban: 'TR32 0001 0026 9496 5272 1850 03' },
    { doviz: 'GBP', iban: 'TR75 0001 0026 9496 5272 1850 05' },
    { doviz: 'CAD', iban: 'TR05 0001 0026 9496 5272 1850 04' },
  ]},
  { banka: 'QNB Finansbank', color: '#6F2DA8', hesapAdi: 'ONEDU YURTDISI EGITIM DANISMANLIGI LIMITED SIRKETI', hesaplar: [
    { doviz: 'USD', iban: 'TR52 0011 1000 0000 0115 2336 32' },
    { doviz: 'EUR', iban: 'TR78 0011 1000 0000 0115 2336 49' },
    { doviz: 'GBP', iban: 'TR84 0011 1000 0000 0115 2336 38' },
    { doviz: 'CAD', iban: 'TR19 0011 1000 0000 0115 2336 44' },
  ]},
]

function BankDetails() {
  const [openBank, setOpenBank] = useState(null)
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-4">
      <div className="px-4 sm:px-6 py-3 border-b border-gray-100 flex items-center gap-2"
        style={{ background: '#FAFAF8' }}>
        <span className="text-sm">💳</span>
        <span className="text-xs font-medium text-gray-500 font-body uppercase tracking-wide">Ödeme Bilgileri</span>
      </div>
      <div className="p-4">
        <p className="text-sm text-gray-500 font-body mb-3">Ödemenizi aşağıdaki banka hesaplarından birine yapabilirsiniz. Detayları görmek için bankaya tıklayın:</p>
        <div className="space-y-2">
          {BANKS.map((bank, i) => (
            <div key={i} className="border border-gray-200 rounded-xl overflow-hidden">
              <button
                onClick={() => setOpenBank(openBank === i ? null : i)}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors text-left"
              >
                <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                  style={{ background: bank.color }}>{bank.banka[0]}</div>
                <span className="text-sm font-medium text-gray-800 font-body flex-1">{bank.banka}</span>
                <span className="text-gray-400 text-xs">{openBank === i ? '▲' : '▼'}</span>
              </button>
              {openBank === i && (
                <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 space-y-2">
                  <div className="text-xs text-gray-500 font-body mb-1">Hesap Adı: <span className="text-gray-700">{bank.hesapAdi}</span></div>
                  {bank.hesaplar.map((h, j) => (
                    <div key={j} className="flex items-center gap-2">
                      <span className="text-xs font-medium text-gray-500 font-body w-10">{h.doviz}</span>
                      <span className="text-sm font-mono text-gray-800 select-all flex-1">{h.iban}</span>
                      <button onClick={() => navigator.clipboard.writeText(h.iban.replace(/\s/g, ''))}
                        className="text-xs text-blue-600 hover:text-blue-800 font-body whitespace-nowrap">📋 Kopyala</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── Signature Canvas ────────────────────────────────────────────────────────
function SignatureCanvas({ onSigned, onClear }) {
  const canvasRef = useRef(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [isEmpty, setIsEmpty] = useState(true)
  const lastPos = useRef(null)

  const getPos = (e, canvas) => {
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    if (e.touches && e.touches.length) {
      return {
        x: (e.touches[0].clientX - rect.left) * scaleX,
        y: (e.touches[0].clientY - rect.top) * scaleY,
      }
    }
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    }
  }

  const startDraw = (e) => {
    e.preventDefault()
    const canvas = canvasRef.current
    const pos = getPos(e, canvas)
    const ctx = canvas.getContext('2d')
    ctx.beginPath(); ctx.moveTo(pos.x, pos.y)
    lastPos.current = pos
    setIsDrawing(true)
    setIsEmpty(false)
  }

  const draw = (e) => {
    if (!isDrawing) return
    e.preventDefault()
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const pos = getPos(e, canvas)
    ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0D1528'
    ctx.beginPath(); ctx.moveTo(lastPos.current.x, lastPos.current.y); ctx.lineTo(pos.x, pos.y); ctx.stroke()
    lastPos.current = pos
  }

  const stopDraw = () => {
    if (!isDrawing) return
    setIsDrawing(false)
    if (!isEmpty) {
      onSigned(canvasRef.current.toDataURL('image/png'))
    }
  }

  const clearCanvas = () => {
    const canvas = canvasRef.current
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height)
    setIsEmpty(true)
    onClear()
  }

  useEffect(() => {
    const canvas = canvasRef.current
    const opts = { passive: false }
    canvas.addEventListener('touchstart', startDraw, opts)
    canvas.addEventListener('touchmove', draw, opts)
    canvas.addEventListener('touchend', stopDraw, opts)
    return () => {
      canvas.removeEventListener('touchstart', startDraw)
      canvas.removeEventListener('touchmove', draw)
      canvas.removeEventListener('touchend', stopDraw)
    }
  })

  return (
    <div>
      <div className="relative rounded-xl overflow-hidden border-2 border-dashed"
        style={{ background: '#FAFAF8', borderColor: isEmpty ? '#D1D5DB' : '#B8902A' }}>
        <canvas ref={canvasRef} width={700} height={160}
          className="w-full block cursor-crosshair"
          onMouseDown={startDraw} onMouseMove={draw}
          onMouseUp={stopDraw} onMouseLeave={stopDraw} />
        {isEmpty && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-center">
              <p className="text-gray-400 text-sm font-body">✍️ İmzanızı buraya çizin</p>
              <p className="text-gray-300 text-xs mt-1 font-body">Fare veya parmağınızla imzalayabilirsiniz</p>
            </div>
          </div>
        )}
      </div>
      <div className="flex justify-between items-center mt-2">
        <p className="text-xs text-gray-500 font-body">İmzanız dijital olarak kaydedilecektir</p>
        <button type="button" onClick={clearCanvas}
          className="text-xs text-gray-400 hover:text-red-400 transition-colors font-body">
          ↺ Temizle
        </button>
      </div>
    </div>
  )
}

// ─── Field Input Component ───────────────────────────────────────────────────
function FieldInput({ field, value, onChange }) {
  const inputClass = "w-full px-4 py-2.5 rounded-lg text-sm font-body border transition-colors focus:outline-none focus:ring-2 focus:ring-yellow-500/30 focus:border-yellow-600 border-gray-200 bg-white text-gray-900 placeholder-gray-400"

  const commonProps = {
    value: value || '',
    onChange: (e) => onChange(e.target.value),
    required: field.required,
    className: inputClass,
  }

  switch (field.type) {
    case 'textarea':
      return <textarea {...commonProps} rows={3} placeholder={`${field.label}...`} />
    case 'date':
      return <input {...commonProps} type="date" />
    case 'email':
      return <input {...commonProps} type="email" placeholder="ornek@email.com" />
    case 'phone':
      return <input {...commonProps} type="tel" placeholder="05XX XXX XX XX" />
    case 'tc':
      return <input {...commonProps} type="text" maxLength={11} pattern="[0-9]{11}" placeholder="XXXXXXXXXXX" inputMode="numeric" />
    case 'select':
      return (
        <select {...commonProps}>
          <option value="">Seçiniz...</option>
          {(field.options || []).map(opt => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
      )
    default:
      return <input {...commonProps} type="text" placeholder={`${field.label}...`} />
  }
}

// ─── PDF Download (uses shared premium engine from lib/pdfUtils.js) ──────────

// ─── Step Indicator ──────────────────────────────────────────────────────────
function StepIndicator({ current }) {
  const steps = [
    { key: 'review', label: 'Sözleşme', icon: '📄' },
    { key: 'fill', label: 'Bilgiler', icon: '✏️' },
    { key: 'sign', label: 'İmza', icon: '✍️' },
    { key: 'done', label: 'Tamamlandı', icon: '✅' },
  ]
  const currentIdx = steps.findIndex(s => s.key === current)

  return (
    <div className="flex items-center gap-1 sm:gap-2">
      {steps.map((s, i) => (
        <div key={s.key} className="flex items-center gap-1">
          <div className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full text-xs flex items-center justify-center font-body transition-all ${
            i === currentIdx ? 'font-bold' : i < currentIdx ? 'opacity-80' : 'opacity-40'
          }`}
            style={i <= currentIdx
              ? { background: i === currentIdx ? '#D4A853' : '#2a5a3a', color: i === currentIdx ? '#050810' : '#fff' }
              : { background: 'rgba(255,255,255,0.08)', color: '#6B7280' }}>
            {i < currentIdx ? '✓' : i + 1}
          </div>
          <span className={`text-xs font-body hidden sm:block ${
            i === currentIdx ? 'text-yellow-400' : i < currentIdx ? 'text-green-400' : 'text-gray-600'
          }`} style={i === currentIdx ? { color: '#D4A853' } : {}}>
            {s.label}
          </span>
          {i < steps.length - 1 && <span className="text-gray-700 text-xs mx-0.5">›</span>}
        </div>
      ))}
    </div>
  )
}

// ─── Loading Spinner ─────────────────────────────────────────────────────────
function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: '#F7F5F0' }}>
      <Head><title>Sözleşme Yükleniyor...</title></Head>
      <div className="text-center space-y-3">
        <div className="w-8 h-8 border-2 border-yellow-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm text-gray-500 font-body">Sözleşme yükleniyor...</p>
      </div>
    </div>
  )
}

// ─── Main Page ───────────────────────────────────────────────────────────────
export default function SignPage() {
  const router = useRouter()
  const { id, preview } = router.query

  const [contract, setContract] = useState(null)
  const [pageState, setPageState] = useState('loading') // loading | notfound | expired | ready
  const [step, setStep] = useState('review') // review | fill | sign | done
  const [agreed, setAgreed] = useState(false)
  const [signature, setSignature] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [downloading, setDownloading] = useState(false)
  const [fieldValues, setFieldValues] = useState({})

  // Fetch contract data via API (client-side)
  useEffect(() => {
    if (!id) return
    fetch(`/api/contract/${id}`)
      .then(r => {
        if (r.status === 404) { setPageState('notfound'); return null }
        return r.json()
      })
      .then(data => {
        if (!data) return
        if (data.status === 'expired') { setPageState('expired'); setContract(data); return }
        setContract(data)
        // Initialize prefilled fields
        if (data.prefilledFields) {
          setFieldValues(prev => ({ ...data.prefilledFields, ...prev }))
        }
        setPageState('ready')
      })
      .catch(() => setPageState('notfound'))
  }, [id])

  // Build rendered HTML with current field values
  const getRenderedHtml = useCallback(() => {
    if (!contract) return ''
    const allValues = { 'öğrenci_adı': contract.studentName, ...fieldValues }
    let html = contract.templateHtml || ''
    for (const [key, value] of Object.entries(allValues)) {
      html = html.replaceAll(`{{${key}}}`, value || '')
    }
    html = html.replace(/\{\{([^}]+)\}\}/g, '<span style="background:#FEF3C7;padding:2px 8px;border-radius:4px;border:1px dashed #D97706;font-size:12px;color:#92400E;">$1</span>')
    return html
  }, [contract, fieldValues])

  // Get fields the student needs to fill (not pre-filled by admin)
  const getRequiredFields = useCallback(() => {
    if (!contract?.fields) return []
    return contract.fields.filter(f => !contract.prefilledFields?.[f.key])
  }, [contract])

  const requiredFields = pageState === 'ready' ? getRequiredFields() : []
  const hasFieldsToFill = requiredFields.length > 0

  const validateFields = () => {
    for (const field of requiredFields) {
      if (field.required && !fieldValues[field.key]?.trim()) {
        setError(`"${field.label}" alanı zorunludur.`)
        return false
      }
      if (field.type === 'tc' && fieldValues[field.key]) {
        if (!/^\d{11}$/.test(fieldValues[field.key])) {
          setError('T.C. Kimlik No 11 haneli olmalıdır.')
          return false
        }
      }
    }
    return true
  }

  // Page states
  if (pageState === 'loading') return <LoadingScreen />

  if (pageState === 'notfound') {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#050810' }}>
        <Head><title>Sözleşme Bulunamadı</title></Head>
        <div className="text-center space-y-3">
          <div className="text-5xl">🔍</div>
          <h2 className="font-display text-xl text-white">Sözleşme Bulunamadı</h2>
          <p className="text-sm text-gray-500 font-body">Bu link geçersiz veya süresi dolmuş olabilir.</p>
        </div>
      </div>
    )
  }

  if (pageState === 'expired') {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#050810' }}>
        <Head><title>Süre Dolmuş</title></Head>
        <div className="text-center space-y-3">
          <div className="text-5xl">⏰</div>
          <h2 className="font-display text-xl text-white">Sözleşme Süresi Dolmuş</h2>
          <p className="text-sm text-gray-500 font-body">Bu imzalama linkinin süresi geçmiştir. Lütfen kurumunuzla iletişime geçin.</p>
        </div>
      </div>
    )
  }

  if (contract?.status === 'signed' && !preview) {
    return <AlreadySigned contract={contract} />
  }

  const handleContinueToFill = () => {
    if (hasFieldsToFill) setStep('fill')
    else setStep('sign')
  }

  const handleContinueToSign = () => {
    if (!validateFields()) return
    setError('')
    setStep('sign')
  }

  const handleSubmit = async () => {
    if (!signature) { setError('Lütfen imzanızı çizin.'); return }
    if (!agreed) { setError('Lütfen sözleşmeyi okuduğunuzu onaylayın.'); return }
    setError('')
    setSubmitting(true)
    try {
      const res = await fetch(`/api/contract/${contract.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'signed',
          signatureData: signature,
          filledFields: fieldValues,
        }),
      })
      if (res.ok) {
        const updated = await res.json()
        setContract(updated)
        setStep('done')
      } else {
        const data = await res.json()
        setError(data.error || 'İmzalama sırasında bir hata oluştu.')
      }
    } catch {
      setError('Bağlantı hatası. Lütfen tekrar deneyin.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDownloadPDF = async () => {
    setDownloading(true)
    try {
      const finalHtml = contract.finalHtml || getRenderedHtml()
      await downloadPremiumPDF(contract, finalHtml, signature || contract.signatureData)
    } catch (err) {
      console.error('PDF oluşturma hatası:', err)
      alert('PDF oluşturulurken bir hata oluştu.')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <>
      <Head>
        <title>{contract.contractLabel} — İmzalama</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,400&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600&display=swap" rel="stylesheet" />
      </Head>

      <div className="min-h-screen" style={{ background: '#F7F5F0' }}>
        {/* Top bar */}
        <div style={{ background: '#0A0F1E', borderBottom: '1px solid rgba(212,168,83,0.2)' }}>
          <div className="max-w-3xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded flex items-center justify-center text-xs"
                style={{ background: 'linear-gradient(135deg,#D4A853,#B8902A)' }}>📄</div>
              <span className="font-display text-sm" style={{ color: '#D4A853' }}>ONEDU İmzalama</span>
            </div>
            {step !== 'done' && <StepIndicator current={step} />}
          </div>
        </div>

        {/* ── Step: Done ─────────────────────────────────────────────── */}
        {step === 'done' ? (
          <div className="max-w-xl mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center animate-fade-in">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 sm:p-10">
              <div className="text-6xl mb-6">🎉</div>
              <h1 className="font-display text-2xl sm:text-3xl text-gray-900 mb-3">Sözleşme İmzalandı!</h1>
              <p className="text-gray-600 font-body mb-2">
                <strong>{contract.studentName}</strong>, <strong>{contract.contractLabel}</strong> başarıyla imzalandı.
              </p>
              <p className="text-sm text-gray-500 font-body mb-8">
                İmzaladığınız tarih: <strong>{new Date(contract.signedAt || Date.now()).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}</strong>
              </p>
              {(signature || contract.signatureData) && (
                <div className="border border-gray-200 rounded-xl p-4 bg-gray-50 mb-6 inline-block">
                  <p className="text-xs text-gray-400 font-body mb-2">Kayıtlı İmzanız</p>
                  <img src={signature || contract.signatureData} alt="İmza" className="max-w-xs max-h-20 mx-auto" />
                </div>
              )}

              <button
                onClick={handleDownloadPDF}
                disabled={downloading}
                className="w-full flex items-center justify-center gap-2 rounded-xl font-body font-semibold text-sm py-3.5 px-6 transition-all"
                style={{
                  background: 'linear-gradient(135deg,#D4A853,#B8902A)',
                  color: '#050810',
                  boxShadow: '0 4px 16px rgba(212,168,83,0.3)',
                }}>
                {downloading ? (
                  <><span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin inline-block" /> PDF Oluşturuluyor...</>
                ) : '📥 İmzalı Sözleşmeyi İndir (PDF)'}
              </button>

              <p className="text-xs text-gray-400 font-body mt-6">
                Bu işlemin bir kopyası kayıt altına alınmıştır ve kurumunuza iletilmiştir.
              </p>
            </div>

            {/* Banka Bilgileri — imza sonrası da göster */}
            {contract.pricing && contract.pricing.netTutar > 0 && (
              <div className="mt-4">
                <BankDetails />
              </div>
            )}
          </div>

        /* ── Step: Review ────────────────────────────────────────────── */
        ) : step === 'review' ? (
          <div className="max-w-3xl mx-auto px-4 py-6 sm:py-8 animate-fade-in">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 mb-4 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h2 className="font-display text-lg sm:text-xl text-gray-900">{contract.contractLabel}</h2>
                <p className="text-sm text-gray-500 font-body mt-0.5">
                  Sayın <strong>{contract.studentName}</strong>, imzalamanız bekleniyor
                </p>
                {contract.message && (
                  <p className="text-xs text-blue-600 font-body mt-1.5 italic">&ldquo;{contract.message}&rdquo;</p>
                )}
              </div>
              <div className="text-left sm:text-right">
                <p className="text-xs text-gray-400 font-body">Gönderim Tarihi</p>
                <p className="text-sm font-mono text-gray-600">
                  {new Date(contract.createdAt).toLocaleDateString('tr-TR')}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-4">
              <div className="px-4 sm:px-6 py-3 border-b border-gray-100 flex items-center gap-2"
                style={{ background: '#FAFAF8' }}>
                <span className="text-sm">📄</span>
                <span className="text-xs font-medium text-gray-500 font-body uppercase tracking-wide">Sözleşme İçeriği</span>
              </div>
              <div className="p-4 sm:p-8 prose prose-gray max-w-none contract-content"
                style={{ fontFamily: 'DM Sans, sans-serif', fontSize: '14px', lineHeight: '1.8', color: '#374151' }}
                dangerouslySetInnerHTML={{ __html: getRenderedHtml() }} />
            </div>

            {/* Banka Bilgileri — sadece ücretli sözleşmelerde */}
            {contract.pricing && contract.pricing.netTutar > 0 && (
              <BankDetails />
            )}

            <div className="flex justify-end">
              <button onClick={handleContinueToFill}
                className="btn-primary flex items-center gap-2 px-6 sm:px-8">
                {hasFieldsToFill ? 'Devam Et: Bilgileri Doldur →' : 'Devam Et: İmzala →'}
              </button>
            </div>
          </div>

        /* ── Step: Fill Fields ───────────────────────────────────────── */
        ) : step === 'fill' ? (
          <div className="max-w-2xl mx-auto px-4 py-6 sm:py-8 animate-fade-in">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 sm:p-6">
              <div className="flex items-center gap-3 mb-1">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg"
                  style={{ background: '#FEF3C7' }}>✏️</div>
                <div>
                  <h2 className="font-display text-xl text-gray-900">Bilgilerinizi Doldurun</h2>
                  <p className="text-sm text-gray-500 font-body">Aşağıdaki alanları eksiksiz doldurunuz.</p>
                </div>
              </div>

              <div className="space-y-4 mt-6">
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1.5 font-body">Öğrenci Ad Soyadı</label>
                  <input type="text" value={contract.studentName} disabled
                    className="w-full px-4 py-2.5 rounded-lg text-sm font-body border border-gray-200 bg-gray-50 text-gray-500 cursor-not-allowed" />
                </div>

                {requiredFields.map(field => (
                  <div key={field.key}>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5 font-body">
                      {field.label}
                      {field.required && <span className="text-red-400 ml-0.5">*</span>}
                    </label>
                    <FieldInput
                      field={field}
                      value={fieldValues[field.key]}
                      onChange={(val) => setFieldValues(prev => ({ ...prev, [field.key]: val }))}
                    />
                  </div>
                ))}
              </div>

              {error && (
                <div className="mt-4 text-sm text-red-600 font-body bg-red-50 border border-red-100 rounded-lg px-4 py-2.5">
                  ⚠️ {error}
                </div>
              )}

              <div className="flex gap-3 mt-6">
                <button onClick={() => { setStep('review'); setError('') }}
                  className="flex-1 py-2.5 px-4 rounded-lg font-body text-sm border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors">
                  ← Geri
                </button>
                <button onClick={handleContinueToSign}
                  className="btn-primary flex-1 flex items-center justify-center gap-2">
                  Devam Et: İmzala →
                </button>
              </div>
            </div>

            {/* Live preview */}
            <div className="mt-4 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="px-4 sm:px-6 py-2.5 border-b border-gray-100 flex items-center gap-2"
                style={{ background: '#FAFAF8' }}>
                <span className="text-sm">👁</span>
                <span className="text-xs font-medium text-gray-500 font-body uppercase tracking-wide">Canlı Önizleme</span>
              </div>
              <div className="p-4 sm:p-6 prose prose-gray prose-sm max-w-none contract-content"
                style={{ fontFamily: 'DM Sans, sans-serif', fontSize: '12px', lineHeight: '1.6', color: '#6B7280', maxHeight: '300px', overflow: 'auto' }}
                dangerouslySetInnerHTML={{ __html: getRenderedHtml() }} />
            </div>
          </div>

        /* ── Step: Sign ──────────────────────────────────────────────── */
        ) : (
          <div className="max-w-2xl mx-auto px-4 py-6 sm:py-8 animate-fade-in">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 sm:p-6">
              <h2 className="font-display text-2xl text-gray-900 mb-1">İmzalama</h2>
              <p className="text-sm text-gray-500 font-body mb-6">
                Aşağıdaki alana imzanızı çizerek sözleşmeyi onaylayın.
              </p>

              <div className="mb-5">
                <label className="block text-sm font-medium text-gray-700 mb-2 font-body">İmzanız *</label>
                <SignatureCanvas
                  onSigned={(data) => { setSignature(data); setError('') }}
                  onClear={() => setSignature(null)} />
              </div>

              <label className="flex items-start gap-3 cursor-pointer mb-5 p-4 rounded-xl transition-colors"
                style={{ background: agreed ? 'rgba(212,168,83,0.08)' : '#F9FAFB', border: `1px solid ${agreed ? 'rgba(212,168,83,0.3)' : '#E5E7EB'}` }}>
                <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-yellow-600 flex-shrink-0" />
                <span className="text-sm text-gray-700 font-body">
                  Sözleşmeyi okudum, anladım ve kabul ediyorum. Bu dijital imzanın yasal olarak geçerli olduğunu onaylıyorum.
                </span>
              </label>

              {error && (
                <div className="mb-4 text-sm text-red-600 font-body bg-red-50 border border-red-100 rounded-lg px-4 py-2.5">
                  ⚠️ {error}
                </div>
              )}

              <div className="flex gap-3">
                <button onClick={() => { setStep(hasFieldsToFill ? 'fill' : 'review'); setError('') }}
                  className="flex-1 py-2.5 px-4 rounded-lg font-body text-sm border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors">
                  ← Geri
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={submitting || !signature || !agreed}
                  className="flex-1 flex items-center justify-center gap-2 rounded-lg font-body font-semibold text-sm transition-all"
                  style={{
                    background: (!signature || !agreed) ? '#D1D5DB' : 'linear-gradient(135deg,#D4A853,#B8902A)',
                    color: (!signature || !agreed) ? '#9CA3AF' : '#050810',
                    padding: '0.625rem 1.5rem',
                    cursor: (!signature || !agreed) ? 'not-allowed' : 'pointer',
                  }}>
                  {submitting ? (
                    <><span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin inline-block" /> İmzalanıyor...</>
                  ) : '✍️ Sözleşmeyi İmzala'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  )
}

// ─── Already Signed ──────────────────────────────────────────────────────────
function AlreadySigned({ contract }) {
  const [downloading, setDownloading] = useState(false)

  const handleDownload = async () => {
    setDownloading(true)
    try {
      await downloadPremiumPDF(contract, contract.finalHtml || '', contract.signatureData)
    } catch (err) {
      console.error('PDF oluşturma hatası:', err)
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-start p-4 sm:p-6 pt-12 sm:pt-20" style={{ background: '#F7F5F0' }}>
      <Head>
        <title>Sözleşme Zaten İmzalandı</title>
        <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600&family=DM+Sans:wght@400;500&display=swap" rel="stylesheet" />
      </Head>
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 sm:p-10 max-w-md w-full text-center">
        <div className="text-5xl mb-4">✅</div>
        <h2 className="font-display text-2xl text-gray-900 mb-2">Zaten İmzalandı</h2>
        <p className="text-gray-500 font-body text-sm mb-4">
          Bu sözleşme <strong>{new Date(contract.signedAt).toLocaleDateString('tr-TR', { day:'numeric',month:'long',year:'numeric' })}</strong> tarihinde imzalandı.
        </p>
        {contract.signatureData && (
          <div className="border border-gray-100 rounded-xl p-4 mb-6">
            <p className="text-xs text-gray-400 font-body mb-2">Kaydedilen İmza</p>
            <img src={contract.signatureData} alt="İmza" className="max-h-16 mx-auto" />
          </div>
        )}
        <button
          onClick={handleDownload}
          disabled={downloading}
          className="w-full flex items-center justify-center gap-2 rounded-xl font-body font-semibold text-sm py-3 px-6 transition-all"
          style={{
            background: 'linear-gradient(135deg,#D4A853,#B8902A)',
            color: '#050810',
          }}>
          {downloading ? 'İndiriliyor...' : '📥 İmzalı Sözleşmeyi İndir'}
        </button>
      </div>

      {/* Banka Bilgileri — ücretli sözleşmelerde */}
      {contract.pricing && contract.pricing.netTutar > 0 && (
        <div className="max-w-xl w-full mt-4">
          <BankDetails />
        </div>
      )}
    </div>
  )
}
