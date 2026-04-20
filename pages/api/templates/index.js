// pages/api/templates/index.js
// Returns all package templates with their services/pricing info
import { getPackageTemplates, updatePackageTemplate } from '../../../lib/contracts'

export default function handler(req, res) {
  if (req.method === 'GET') {
    return res.status(200).json(getPackageTemplates())
  }

  if (req.method === 'PUT') {
    // Update a template's default services/pricing
    const { key, services, pricing } = req.body
    if (!key) return res.status(400).json({ error: 'Template key gerekli' })
    updatePackageTemplate(key, { services, pricing })
    return res.status(200).json({ success: true })
  }

  return res.status(405).json({ error: 'Method not allowed' })
}
