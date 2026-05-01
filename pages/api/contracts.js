// pages/api/contracts.js
// Returns all contracts (for admin dashboard) — PROTECTED
import { getAllContracts, updateContract } from '../../lib/contracts'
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

  // Auto-expire: pending sözleşmelerin süresini kontrol et
  const now = new Date()
  const updated = await Promise.all(
    contracts.map(async (c) => {
      if (c.status === 'pending' && c.expiresAt && new Date(c.expiresAt) < now) {
        await updateContract(c.id, { status: 'expired' })
        return { ...c, status: 'expired' }
      }
      return c
    })
  )

  return new Response(JSON.stringify(updated), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}
