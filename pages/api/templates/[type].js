// pages/api/templates/[type].js
import { getTemplate } from '../../../lib/contracts'

export const config = { runtime: 'edge' }

export default async function handler(req) {
  const url = new URL(req.url)
  const type = url.pathname.split('/').pop()

  if (req.method === 'GET') {
    const tpl = getTemplate(type)
    if (!tpl) return new Response(JSON.stringify({ error: 'Şablon bulunamadı' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    })
    return new Response(JSON.stringify({ type, ...tpl }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  return new Response(null, { status: 405 })
}
