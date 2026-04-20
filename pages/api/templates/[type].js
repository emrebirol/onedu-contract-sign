// pages/api/templates/[type].js
import { getTemplate, saveTemplate, deleteTemplate } from '../../../lib/contracts'

export default function handler(req, res) {
  const { type } = req.query

  if (req.method === 'GET') {
    const tpl = getTemplate(type)
    if (!tpl) return res.status(404).json({ error: 'Şablon bulunamadı' })
    return res.status(200).json({ type, ...tpl })
  }

  if (req.method === 'PUT') {
    const { label, html, fields } = req.body
    if (!html) return res.status(400).json({ error: 'İçerik boş olamaz' })
    const updated = saveTemplate(type, { label, html, fields })
    return res.status(200).json({ type, ...updated })
  }

  if (req.method === 'DELETE') {
    const ok = deleteTemplate(type)
    if (!ok) return res.status(403).json({ error: 'Varsayılan şablonlar silinemez' })
    return res.status(200).json({ deleted: true })
  }

  return res.status(405).end()
}
