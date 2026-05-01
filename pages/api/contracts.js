// pages/api/contracts.js
// Returns all contracts (for admin dashboard) — PROTECTED
import { getAllContracts } from '../../lib/contracts'
import { verifyAdmin } from '../../lib/auth'

export const config = { runtime: 'edge' }

export default async function handler(req) {
  if (req.method !== 'GET') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  if (!verifyAdmin(req)) {
    return new Response(JSON.stringify({ error: 'Yetkisiz erişim' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const contracts = await getAllContracts()
  return new Response(JSON.stringify(contracts), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}
