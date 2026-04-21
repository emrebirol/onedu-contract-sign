// pages/api/contracts.js
// Returns all contracts (for admin dashboard) — PROTECTED
import { getAllContracts } from '../../lib/contracts'
import { withAdminAuth } from '../../lib/auth'

export default withAdminAuth(async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  const contracts = await getAllContracts()
  return res.status(200).json(contracts)
})
