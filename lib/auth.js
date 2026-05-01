// lib/auth.js
// Simple admin authentication for edge API routes

const ADMIN_PASSWORD = 'OneduAdmin2026*'

export function verifyAdmin(req) {
  // Web API Headers (edge runtime)
  const authHeader = req.headers.get('x-admin-auth') || req.headers.get('authorization')
  if (!authHeader) return false
  // Support both "Bearer <password>" and direct password
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : authHeader
  return token === ADMIN_PASSWORD
}
