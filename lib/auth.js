// lib/auth.js
// Simple admin authentication middleware for API routes

const ADMIN_PASSWORD = 'OneduAdmin2026*'

export function verifyAdmin(req) {
  const authHeader = req.headers['x-admin-auth'] || req.headers['authorization']
  if (!authHeader) return false
  // Support both "Bearer <password>" and direct password
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : authHeader
  return token === ADMIN_PASSWORD
}

export function withAdminAuth(handler) {
  return async (req, res) => {
    if (!verifyAdmin(req)) {
      return res.status(401).json({ error: 'Yetkisiz erişim' })
    }
    return handler(req, res)
  }
}
