// pages/api/templates/index.js
// Returns all package templates with their services/pricing info
import { getPackageTemplates, updatePackageTemplate } from '../../../lib/contracts'

export const config = { runtime: 'edge' }

export default async function handler(req) {
  if (req.method === 'GET') {
    return new Response(JSON.stringify(getPackageTemplates()), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  if (req.method === 'PUT') {
    // Update a template's default services/pricing
    const { key, services, pricing } = await req.json()
    if (!key) return new Response(JSON.stringify({ error: 'Template key gerekli' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
    updatePackageTemplate(key, { services, pricing })
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  return new Response(JSON.stringify({ error: 'Method not allowed' }), {
    status: 405,
    headers: { 'Content-Type': 'application/json' },
  })
}
