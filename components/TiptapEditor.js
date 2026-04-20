// components/TiptapEditor.js — Full Word-like editor with Tiptap
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import TextAlign from '@tiptap/extension-text-align'
import TextStyle from '@tiptap/extension-text-style'
import Color from '@tiptap/extension-color'
import Highlight from '@tiptap/extension-highlight'
import Table from '@tiptap/extension-table'
import TableRow from '@tiptap/extension-table-row'
import TableCell from '@tiptap/extension-table-cell'
import TableHeader from '@tiptap/extension-table-header'
import Placeholder from '@tiptap/extension-placeholder'
import CharacterCount from '@tiptap/extension-character-count'
import { useEffect, useState, useRef, useCallback } from 'react'

// ── Toolbar button ─────────────────────────────────────────────────────────────
function Btn({ onClick, active, title, disabled, children, danger, wide }) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onMouseDown={e => { e.preventDefault(); onClick() }}
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        height: 28, minWidth: wide ? 'auto' : 28, padding: wide ? '0 8px' : '0',
        gap: 3, borderRadius: 5, border: 'none', cursor: disabled ? 'not-allowed' : 'pointer',
        fontSize: 13, fontFamily: 'DM Sans, sans-serif', fontWeight: 500,
        background: active ? 'rgba(212,168,83,0.18)' : 'transparent',
        color: danger ? '#EF4444' : active ? '#D4A853' : disabled ? '#374151' : '#64748B',
        outline: 'none', transition: 'all 0.12s',
      }}
    >
      {children}
    </button>
  )
}

function Sep() {
  return <div style={{ width: 1, height: 18, background: 'rgba(0,0,0,0.1)', margin: '0 3px', flexShrink: 0 }} />
}

// ── Font size selector ─────────────────────────────────────────────────────────
const FONT_SIZES = ['10', '11', '12', '14', '16', '18', '20', '24', '28', '32', '36', '48']
const HEADING_LABELS = ['Normal', 'Başlık 1', 'Başlık 2', 'Başlık 3']

function Select({ value, onChange, options, style }) {
  return (
    <select value={value} onChange={e => onChange(e.target.value)}
      style={{
        height: 26, border: '1px solid rgba(0,0,0,0.12)', borderRadius: 4,
        fontSize: 12, fontFamily: 'DM Sans, sans-serif', background: '#FAFAF8',
        color: '#374151', cursor: 'pointer', padding: '0 4px', outline: 'none',
        ...style,
      }}>
      {options.map(o => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}
    </select>
  )
}

// ── Color picker button ────────────────────────────────────────────────────────
const TEXT_COLORS = ['#000000','#374151','#B91C1C','#B45309','#15803D','#1D4ED8','#7C3AED','#BE185D','#9CA3AF']
const HIGHLIGHT_COLORS = ['#FEF9C3','#DCFCE7','#DBEAFE','#FCE7F3','#F3F4F6','#FEE2E2']

function ColorPicker({ type, editor }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const colors = type === 'text' ? TEXT_COLORS : HIGHLIGHT_COLORS
  const icon = type === 'text' ? 'A' : '▐'
  const currentColor = type === 'text'
    ? editor.getAttributes('textStyle').color || '#000000'
    : editor.getAttributes('highlight').color || 'transparent'

  useEffect(() => {
    const handler = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const apply = (color) => {
    if (type === 'text') {
      editor.chain().focus().setColor(color).run()
    } else {
      editor.chain().focus().setHighlight({ color }).run()
    }
    setOpen(false)
  }

  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-block' }}>
      <Btn title={type === 'text' ? 'Metin Rengi' : 'Vurgu Rengi'} onClick={() => setOpen(v => !v)} wide>
        <span style={{ fontWeight: 700, color: type === 'text' ? currentColor : '#374151', borderBottom: type !== 'text' ? `3px solid ${currentColor}` : 'none' }}>{icon}</span>
        <span style={{ fontSize: 8, marginLeft: 1 }}>▾</span>
      </Btn>
      {open && (
        <div style={{
          position: 'absolute', top: 32, left: 0, zIndex: 100,
          background: '#fff', borderRadius: 8, padding: 8,
          boxShadow: '0 8px 32px rgba(0,0,0,0.18), 0 0 0 1px rgba(0,0,0,0.06)',
          display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 5, width: 100
        }}>
          {colors.map(c => (
            <button key={c} onMouseDown={e => { e.preventDefault(); apply(c) }}
              title={c}
              style={{
                width: 24, height: 24, borderRadius: 4, background: c,
                border: `2px solid ${currentColor === c ? '#1D4ED8' : 'rgba(0,0,0,0.12)'}`,
                cursor: 'pointer',
              }} />
          ))}
          {type === 'highlight' && (
            <button onMouseDown={e => { e.preventDefault(); editor.chain().focus().unsetHighlight().run(); setOpen(false) }}
              style={{ gridColumn: 'span 3', fontSize: 10, color: '#6B7280', background: 'none', border: '1px solid #E5E7EB', borderRadius: 4, padding: '2px 4px', cursor: 'pointer' }}>
              Kaldır
            </button>
          )}
        </div>
      )}
    </div>
  )
}

// ── Main TiptapEditor component ───────────────────────────────────────────────
export default function TiptapEditor({ content, onChange }) {
  const [charCount, setCharCount] = useState(0)

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({ placeholder: 'Sözleşme içeriğini buraya yazın...' }),
      CharacterCount,
    ],
    content: content || '',
    onUpdate({ editor }) {
      onChange?.(editor.getHTML())
      setCharCount(editor.storage.characterCount.characters())
    },
    editorProps: {
      attributes: {
        class: 'tiptap-doc',
        spellcheck: 'true',
      },
    },
  })

  // Update content when switching templates
  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content || '', false)
    }
  }, [content])

  const insertPlaceholder = useCallback(() => {
    editor?.chain().focus().insertContent('{{öğrenci_adı}}').run()
  }, [editor])

  // Heading handler
  const getHeadingValue = () => {
    if (!editor) return '0'
    for (let i = 1; i <= 3; i++) {
      if (editor.isActive('heading', { level: i })) return String(i)
    }
    return '0'
  }

  const setHeading = (val) => {
    if (!editor) return
    if (val === '0') editor.chain().focus().setParagraph().run()
    else editor.chain().focus().toggleHeading({ level: parseInt(val) }).run()
  }

  if (!editor) return null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden', background: '#F0EDE8' }}>
      {/* Toolbar */}
      <div style={{
        flexShrink: 0, background: '#FFFFFF',
        borderBottom: '1px solid #E5E7EB',
        padding: '5px 12px',
        display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2,
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
      }}>
        {/* Undo / Redo */}
        <Btn title="Geri Al (Ctrl+Z)" onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()}>↩</Btn>
        <Btn title="İleri Al (Ctrl+Y)" onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()}>↪</Btn>
        <Sep />

        {/* Heading style */}
        <Select
          value={getHeadingValue()}
          onChange={setHeading}
          options={[
            { value: '0', label: 'Normal' },
            { value: '1', label: 'Başlık 1' },
            { value: '2', label: 'Başlık 2' },
            { value: '3', label: 'Başlık 3' },
          ]}
          style={{ width: 90 }}
        />
        <Sep />

        {/* Bold / Italic / Underline / Strike */}
        <Btn title="Kalın (Ctrl+B)" onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive('bold')}><strong>B</strong></Btn>
        <Btn title="İtalik (Ctrl+I)" onClick={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive('italic')}><em>İ</em></Btn>
        <Btn title="Altı Çizili (Ctrl+U)" onClick={() => editor.chain().focus().toggleUnderline().run()} active={editor.isActive('underline')}><u style={{textDecorationStyle:'solid'}}>A</u></Btn>
        <Btn title="Üstü Çizili" onClick={() => editor.chain().focus().toggleStrike().run()} active={editor.isActive('strike')}><s>S</s></Btn>
        <Sep />

        {/* Colors */}
        <ColorPicker type="text" editor={editor} />
        <ColorPicker type="highlight" editor={editor} />
        <Sep />

        {/* Align */}
        <Btn title="Sola Hizala" onClick={() => editor.chain().focus().setTextAlign('left').run()} active={editor.isActive({ textAlign: 'left' })}>⬅</Btn>
        <Btn title="Ortala" onClick={() => editor.chain().focus().setTextAlign('center').run()} active={editor.isActive({ textAlign: 'center' })}>≡</Btn>
        <Btn title="Sağa Hizala" onClick={() => editor.chain().focus().setTextAlign('right').run()} active={editor.isActive({ textAlign: 'right' })}>➡</Btn>
        <Btn title="Yasla" onClick={() => editor.chain().focus().setTextAlign('justify').run()} active={editor.isActive({ textAlign: 'justify' })}>☰</Btn>
        <Sep />

        {/* Lists */}
        <Btn title="Madde Listesi" onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive('bulletList')}>≡</Btn>
        <Btn title="Numaralı Liste" onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive('orderedList')}>①</Btn>
        <Sep />

        {/* Blockquote / Code */}
        <Btn title="Alıntı" onClick={() => editor.chain().focus().toggleBlockquote().run()} active={editor.isActive('blockquote')}>❝</Btn>
        <Btn title="Kod Bloğu" onClick={() => editor.chain().focus().toggleCodeBlock().run()} active={editor.isActive('codeBlock')}>&lt;/&gt;</Btn>
        <Sep />

        {/* Table */}
        <Btn title="Tablo Ekle" onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} wide>
          <span style={{ fontSize: 11 }}>⊞ Tablo</span>
        </Btn>
        {editor.isActive('table') && (
          <>
            <Btn title="Sütun Ekle" onClick={() => editor.chain().focus().addColumnAfter().run()} wide>
              <span style={{ fontSize: 10 }}>+Sütun</span>
            </Btn>
            <Btn title="Satır Ekle" onClick={() => editor.chain().focus().addRowAfter().run()} wide>
              <span style={{ fontSize: 10 }}>+Satır</span>
            </Btn>
            <Btn title="Tabloyu Sil" onClick={() => editor.chain().focus().deleteTable().run()} danger wide>
              <span style={{ fontSize: 10 }}>✕Tablo</span>
            </Btn>
          </>
        )}
        <Sep />

        {/* Horizontal rule */}
        <Btn title="Yatay Çizgi" onClick={() => editor.chain().focus().setHorizontalRule().run()} wide>
          <span style={{ fontSize: 11 }}>─ Çizgi</span>
        </Btn>
        <Sep />

        {/* Placeholder insert */}
        <Btn title="Öğrenci adını ekle" onClick={insertPlaceholder} wide>
          <span style={{ fontSize: 10, color: '#B8902A', fontWeight: 700 }}>{'{{AD}}'}</span>
        </Btn>
      </div>

      {/* Editor scroll area */}
      <div style={{ flex: 1, overflow: 'auto', padding: '32px 0' }}>
        <div style={{
          maxWidth: 760, margin: '0 auto',
          background: '#FFFFFF',
          borderRadius: 4,
          boxShadow: '0 2px 16px rgba(0,0,0,0.12), 0 0 0 1px rgba(0,0,0,0.04)',
          minHeight: 'calc(100vh - 200px)',
          padding: '60px 72px',
        }}>
          <style>{`
            .tiptap-doc {
              outline: none;
              font-family: 'DM Sans', sans-serif;
              font-size: 14px;
              line-height: 1.8;
              color: #1F2937;
              min-height: 300px;
            }
            .tiptap-doc h1 { font-family: 'Cormorant Garamond', serif; font-size: 1.6rem; font-weight: 700; color: #111827; margin: 1.4rem 0 0.6rem; line-height: 1.3; }
            .tiptap-doc h2 { font-family: 'DM Sans', sans-serif; font-size: 1.15rem; font-weight: 700; color: #111827; margin: 1.2rem 0 0.5rem; text-transform: uppercase; letter-spacing: 0.02em; }
            .tiptap-doc h3 { font-family: 'DM Sans', sans-serif; font-size: 1rem; font-weight: 600; color: #374151; margin: 1rem 0 0.4rem; }
            .tiptap-doc p { margin: 0.4rem 0; }
            .tiptap-doc ul { list-style: disc; padding-left: 1.5rem; margin: 0.5rem 0; }
            .tiptap-doc ol { list-style: decimal; padding-left: 1.5rem; margin: 0.5rem 0; }
            .tiptap-doc li { margin: 0.2rem 0; }
            .tiptap-doc blockquote { border-left: 3px solid #D4A853; padding-left: 1rem; margin: 0.8rem 0; color: #6B7280; font-style: italic; }
            .tiptap-doc code { background: #F3F4F6; padding: 0.15em 0.4em; border-radius: 3px; font-size: 0.85em; font-family: 'JetBrains Mono', monospace; }
            .tiptap-doc pre { background: #1E293B; color: #E2E8F0; padding: 1rem; border-radius: 8px; overflow-x: auto; margin: 0.8rem 0; }
            .tiptap-doc pre code { background: none; color: inherit; padding: 0; }
            .tiptap-doc hr { border: none; border-top: 1px solid #E5E7EB; margin: 1rem 0; }
            .tiptap-doc table { border-collapse: collapse; width: 100%; margin: 0.8rem 0; }
            .tiptap-doc th { background: #F9FAFB; font-weight: 600; text-align: left; padding: 8px 12px; border: 1px solid #D1D5DB; font-size: 12px; text-transform: uppercase; letter-spacing: 0.04em; color: #6B7280; }
            .tiptap-doc td { padding: 8px 12px; border: 1px solid #E5E7EB; vertical-align: top; }
            .tiptap-doc tr:hover td { background: #FAFAFA; }
            .tiptap-doc .is-editor-empty:first-child::before {
              content: attr(data-placeholder);
              float: left; color: #D1D5DB; pointer-events: none; height: 0;
            }
            /* Highlight {{öğrenci_adı}} placeholder in editor */
            .tiptap-doc * {
              word-break: break-word;
            }
          `}</style>
          <EditorContent editor={editor} />
        </div>
      </div>

      {/* Status bar */}
      <div style={{
        flexShrink: 0, background: '#FFFFFF', borderTop: '1px solid #E5E7EB',
        padding: '4px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 11, color: '#9CA3AF', fontFamily: 'DM Sans, sans-serif' }}>
          <span>{charCount} karakter</span>
          {editor.isActive('table') && <span style={{ color: '#D4A853' }}>📊 Tablo seçili</span>}
        </div>
        <div style={{ fontSize: 11, color: '#D1D5DB', fontFamily: 'DM Sans, sans-serif' }}>
          {'{{öğrenci_adı}}'} ile öğrenci ismini yerleştirin
        </div>
      </div>
    </div>
  )
}
