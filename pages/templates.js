// pages/templates.js — Word-like Contract Template Editor (Tiptap)
import { useState, useEffect, useCallback, useRef } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import dynamic from 'next/dynamic'

// Tiptap — loaded client-side only (no SSR)
const TiptapEditor = dynamic(() => import('../components/TiptapEditor'), { ssr: false, loading: () => (
  <div className="flex-1 flex items-center justify-center" style={{ background: '#FAFAF8' }}>
    <div className="text-center space-y-2">
      <div className="w-6 h-6 border-2 border-yellow-500 border-t-transparent rounded-full animate-spin mx-auto" />
      <p className="text-sm text-gray-400 font-body">Editör yükleniyor...</p>
    </div>
  </div>
) })

const BUILT_IN = ['enrollment', 'internship', 'consent']

// ── New template modal ─────────────────────────────────────────────────────────
function NewTemplateModal({ onClose, onCreated }) {
  const [label, setLabel] = useState('')
  const [type, setType] = useState('')
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')

  const handleLabel = (v) => {
    setLabel(v)
    setType(v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '').slice(0, 30))
  }

  const submit = async () => {
    if (!label.trim() || !type.trim()) { setErr('Başlık zorunludur.'); return }
    setLoading(true)
    try {
      const res = await fetch('/api/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type, label,
          html: `<h2>${label.toUpperCase()}</h2><p><strong>{{öğrenci_adı}}</strong> için hazırlanmış sözleşmedir.</p><h3>1. KAPSAM</h3><p>Sözleşme içeriğini buraya yazın.</p>`
        }),
      })
      const data = await res.json()
      if (res.ok) { onCreated(data); onClose() }
      else setErr(data.error || 'Hata oluştu')
    } catch { setErr('Bağlantı hatası') }
    finally { setLoading(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(5,8,16,0.88)', backdropFilter: 'blur(10px)' }}>
      <div className="rounded-2xl w-full max-w-sm animate-slide-up"
        style={{ background: '#0D1528', border: '1px solid rgba(212,168,83,0.25)', boxShadow: '0 32px 80px rgba(0,0,0,0.7)' }}>
        <div className="p-5 border-b flex items-center justify-between" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
          <h3 className="font-display text-lg text-white">Yeni Şablon</h3>
          <button onClick={onClose} style={{ color:'#6B7280', background:'none', border:'none', cursor:'pointer', fontSize:20, lineHeight:1 }}>×</button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className="block text-xs text-gray-400 font-body mb-1.5">Şablon Adı *</label>
            <input className="input-field" placeholder="ör. Danışmanlık Sözleşmesi"
              value={label} onChange={e => handleLabel(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && submit()} autoFocus />
          </div>
          <div>
            <label className="block text-xs text-gray-400 font-body mb-1">Sistem Anahtarı</label>
            <input className="input-field font-mono text-xs" value={type}
              onChange={e => setType(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 30))} />
            <p className="text-xs text-gray-600 mt-1 font-body">Sadece harf, rakam, alt çizgi</p>
          </div>
          {err && <p className="text-xs text-red-400 font-body bg-red-900/20 px-3 py-2 rounded-lg">⚠ {err}</p>}
          <div className="flex gap-3 pt-1">
            <button onClick={onClose} style={{ flex:1, background:'rgba(255,255,255,0.05)', color:'#9CA3AF', border:'1px solid rgba(255,255,255,0.08)', borderRadius:8, padding:'8px 16px', cursor:'pointer', fontFamily:'DM Sans,sans-serif', fontSize:14 }}>İptal</button>
            <button onClick={submit} disabled={loading} className="btn-primary" style={{ flex:1 }}>
              {loading ? '...' : '+ Oluştur'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Delete confirm modal ───────────────────────────────────────────────────────
function DeleteModal({ template, onClose, onDeleted }) {
  const [loading, setLoading] = useState(false)
  const del = async () => {
    setLoading(true)
    await fetch(`/api/templates/${template.type}`, { method: 'DELETE' })
    onDeleted()
    onClose()
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(5,8,16,0.88)', backdropFilter: 'blur(10px)' }}>
      <div className="rounded-2xl w-full max-w-sm animate-slide-up"
        style={{ background: '#0D1528', border: '1px solid rgba(239,68,68,0.25)', boxShadow: '0 32px 80px rgba(0,0,0,0.7)' }}>
        <div className="p-6 text-center space-y-3">
          <div className="text-4xl">🗑️</div>
          <h3 className="font-display text-lg text-white">Şablonu Sil</h3>
          <p className="text-sm text-gray-400 font-body">
            <strong className="text-white">{template.label}</strong> şablonunu silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.
          </p>
          <div className="flex gap-3 pt-2">
            <button onClick={onClose} style={{ flex:1, background:'rgba(255,255,255,0.05)', color:'#9CA3AF', border:'1px solid rgba(255,255,255,0.08)', borderRadius:8, padding:'8px 16px', cursor:'pointer', fontFamily:'DM Sans,sans-serif', fontSize:14 }}>İptal</button>
            <button onClick={del} disabled={loading}
              style={{ flex:1, background:'rgba(239,68,68,0.15)', color:'#EF4444', border:'1px solid rgba(239,68,68,0.3)', borderRadius:8, padding:'8px 16px', cursor:'pointer', fontFamily:'DM Sans,sans-serif', fontSize:14, fontWeight:600 }}>
              {loading ? '...' : 'Evet, Sil'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Main page ──────────────────────────────────────────────────────────────────
export default function TemplatesPage() {
  const [templates, setTemplates] = useState({})
  const [selectedType, setSelectedType] = useState(null)
  const [label, setLabel] = useState('')
  const [htmlContent, setHtmlContent] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveStatus, setSaveStatus] = useState('') // '' | 'saving' | 'saved' | 'error'
  const [dirty, setDirty] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const autoSaveTimer = useRef(null)

  const fetchTemplates = useCallback(async () => {
    try {
      const res = await fetch('/api/templates')
      const data = await res.json()
      setTemplates(data)
      return data
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchTemplates() }, [])

  const selectTemplate = useCallback((type, tpls) => {
    const map = tpls || templates
    const tpl = map[type]
    if (!tpl) return
    setSelectedType(type)
    setLabel(tpl.label)
    setHtmlContent(tpl.html)
    setDirty(false)
    setSaveStatus('')
  }, [templates])

  // Auto-select first on load
  useEffect(() => {
    if (!selectedType && Object.keys(templates).length > 0) {
      selectTemplate(Object.keys(templates)[0], templates)
    }
  }, [templates])

  // Auto-save after 1.5s of inactivity
  const scheduleAutoSave = useCallback((type, lbl, html) => {
    clearTimeout(autoSaveTimer.current)
    autoSaveTimer.current = setTimeout(async () => {
      setSaveStatus('saving')
      try {
        const res = await fetch(`/api/templates/${type}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ label: lbl, html }),
        })
        if (res.ok) {
          setSaveStatus('saved')
          setDirty(false)
          setTimeout(() => setSaveStatus(''), 2000)
          fetchTemplates()
        } else {
          setSaveStatus('error')
        }
      } catch {
        setSaveStatus('error')
      }
    }, 1500)
  }, [fetchTemplates])

  const handleContentChange = useCallback((html) => {
    setHtmlContent(html)
    setDirty(true)
    if (selectedType) scheduleAutoSave(selectedType, label, html)
  }, [selectedType, label, scheduleAutoSave])

  const handleLabelChange = useCallback((val) => {
    setLabel(val)
    setDirty(true)
    if (selectedType) scheduleAutoSave(selectedType, val, htmlContent)
  }, [selectedType, htmlContent, scheduleAutoSave])

  const saveNow = async () => {
    if (!selectedType) return
    clearTimeout(autoSaveTimer.current)
    setSaving(true)
    setSaveStatus('saving')
    try {
      const res = await fetch(`/api/templates/${selectedType}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label, html: htmlContent }),
      })
      if (res.ok) {
        setSaveStatus('saved')
        setDirty(false)
        setTimeout(() => setSaveStatus(''), 2000)
        fetchTemplates()
      } else { setSaveStatus('error') }
    } finally { setSaving(false) }
  }

  const handleCreated = async (tpl) => {
    const data = await fetchTemplates()
    setTimeout(() => selectTemplate(tpl.type, data), 100)
  }

  const filtered = Object.entries(templates).filter(([, t]) =>
    !search || t.label.toLowerCase().includes(search.toLowerCase())
  )

  const guardedSelect = (type) => {
    if (dirty) {
      if (!confirm('Kaydedilmemiş değişiklikler var. Devam edilsin mi?')) return
    }
    selectTemplate(type)
  }

  return (
    <>
      <Head>
        <title>Şablon Editörü</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,400&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
      </Head>

      <div className="min-h-screen flex flex-col" style={{ background: '#050810' }}>
        {/* Top bar */}
        <div className="flex-shrink-0 border-b z-20 relative" style={{ background: 'rgba(8,13,26,0.96)', borderColor: 'rgba(212,168,83,0.12)', backdropFilter: 'blur(16px)' }}>
          <div className="px-5 py-2.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Link href="/" style={{ textDecoration: 'none' }}>
                <span className="text-xs text-gray-500 hover:text-gray-300 transition-colors font-body flex items-center gap-1">
                  ← Admin
                </span>
              </Link>
              <span style={{ color: '#1F2937' }}>|</span>
              <div className="flex items-center gap-2">
                <span>✏️</span>
                <span className="font-display text-base" style={{ color: '#D4A853' }}>Şablon Editörü</span>
              </div>
            </div>

            {/* Save status */}
            <div className="flex items-center gap-3">
              {saveStatus === 'saving' && (
                <div className="flex items-center gap-1.5 text-xs text-gray-400 font-body">
                  <div className="w-3 h-3 border border-gray-400 border-t-transparent rounded-full animate-spin" />
                  Kaydediliyor...
                </div>
              )}
              {saveStatus === 'saved' && (
                <span className="text-xs text-green-400 font-body animate-fade-in">✓ Kaydedildi</span>
              )}
              {saveStatus === 'error' && (
                <span className="text-xs text-red-400 font-body">✗ Hata</span>
              )}
              {dirty && saveStatus === '' && (
                <span className="text-xs text-yellow-500 font-body">● Değişiklik var</span>
              )}
              <button onClick={saveNow} disabled={saving || !selectedType}
                className="btn-primary text-xs flex items-center gap-1.5 py-1.5 px-4">
                💾 Kaydet
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden" style={{ height: 'calc(100vh - 49px)' }}>
          {/* Sidebar */}
          <div className="flex-shrink-0 flex flex-col border-r" style={{ width: 220, background: 'rgba(8,13,26,0.8)', borderColor: 'rgba(255,255,255,0.05)' }}>
            {/* Search + New */}
            <div className="p-2.5 space-y-2 border-b flex-shrink-0" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
              <button onClick={() => setShowNew(true)} className="btn-primary w-full text-xs py-1.5 flex items-center justify-center gap-1">
                + Yeni Şablon
              </button>
              <input
                className="input-field text-xs py-1.5"
                placeholder="🔍 Ara..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            {/* Template list */}
            <div className="flex-1 overflow-y-auto py-1">
              {loading ? (
                <div className="p-4 text-center text-xs text-gray-600 font-body">Yükleniyor...</div>
              ) : filtered.length === 0 ? (
                <div className="p-4 text-center text-xs text-gray-600 font-body">
                  {search ? 'Eşleşen şablon yok' : 'Henüz şablon yok'}
                </div>
              ) : filtered.map(([type, tpl]) => (
                <div key={type}
                  onClick={() => guardedSelect(type)}
                  className="group mx-1.5 my-0.5 px-3 py-2.5 rounded-xl cursor-pointer transition-all flex items-center justify-between gap-2"
                  style={selectedType === type ? {
                    background: 'rgba(212,168,83,0.12)',
                    border: '1px solid rgba(212,168,83,0.25)',
                  } : {
                    border: '1px solid transparent',
                  }}>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium font-body truncate" style={{ color: selectedType === type ? '#F0D080' : '#CBD5E1' }}>
                      {tpl.label}
                    </p>
                    {tpl.updatedAt && (
                      <p className="text-xs text-gray-600 font-body mt-0.5">
                        {new Date(tpl.updatedAt).toLocaleDateString('tr-TR', { day:'numeric', month:'short' })}
                      </p>
                    )}
                  </div>
                  {!BUILT_IN.includes(type) && (
                    <button
                      onClick={e => { e.stopPropagation(); setDeleteTarget({ type, label: tpl.label }) }}
                      className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 text-xs text-gray-600 hover:text-red-400"
                      title="Sil"
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px 4px' }}>
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Placeholder hint */}
            <div className="p-3 border-t flex-shrink-0" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
              <p className="text-xs text-gray-600 font-body mb-1.5">Öğrenci adı için:</p>
              <code className="text-xs block px-2 py-1.5 rounded font-mono"
                style={{ background: 'rgba(212,168,83,0.08)', color: '#D4A853', border: '1px solid rgba(212,168,83,0.15)' }}>
                {'{{öğrenci_adı}}'}
              </code>
              <p className="text-xs text-gray-600 font-body mt-1.5">
                {Object.keys(templates).length} şablon
              </p>
            </div>
          </div>

          {/* Editor */}
          {selectedType ? (
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Document title */}
              <div className="flex-shrink-0 px-10 pt-6 pb-0" style={{ background: '#F7F5F0' }}>
                <input
                  value={label}
                  onChange={e => handleLabelChange(e.target.value)}
                  className="w-full text-2xl font-display text-gray-900 bg-transparent border-none outline-none placeholder-gray-300"
                  style={{ fontFamily: 'Cormorant Garamond, serif', fontWeight: 600 }}
                  placeholder="Şablon başlığı..."
                />
                <div className="flex items-center gap-3 mt-1 pb-3 border-b" style={{ borderColor: '#E5E7EB' }}>
                  <span className="text-xs text-gray-400 font-body font-mono">{selectedType}</span>
                  {BUILT_IN.includes(selectedType) && (
                    <span className="text-xs text-blue-500 font-body px-1.5 py-0.5 rounded"
                      style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.15)' }}>
                      Varsayılan
                    </span>
                  )}
                </div>
              </div>

              {/* Tiptap rich text editor */}
              <TiptapEditor
                key={selectedType}
                content={htmlContent}
                onChange={handleContentChange}
              />
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center" style={{ background: '#F7F5F0' }}>
              <div className="text-center space-y-4">
                <div className="text-5xl">📝</div>
                <p className="text-gray-500 font-body">Soldaki listeden bir şablon seçin</p>
                <button onClick={() => setShowNew(true)} className="btn-primary text-sm">
                  + Yeni Şablon Oluştur
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {showNew && <NewTemplateModal onClose={() => setShowNew(false)} onCreated={handleCreated} />}
      {deleteTarget && (
        <DeleteModal
          template={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDeleted={() => {
            setDeleteTarget(null)
            if (selectedType === deleteTarget.type) setSelectedType(null)
            fetchTemplates()
          }}
        />
      )}
    </>
  )
}
