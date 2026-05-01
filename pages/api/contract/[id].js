// pages/api/contract/[id].js
// GET: fetch contract details
// PATCH: sign the contract
// PUT: admin update (e.g. manual sign)
// DELETE: remove contract
import { getContract, updateContract, deleteContract, fillPlaceholders } from '../../../lib/contracts'
import { verifyAdmin } from '../../../lib/auth'

export const config = { runtime: 'edge' }

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

export default async function handler(req) {
  const url = new URL(req.url)
  const pathParts = url.pathname.split('/')
  const id = pathParts[pathParts.length - 1]

  if (req.method === 'GET') {
    const contract = await getContract(id)
    if (!contract) return jsonResponse({ error: 'Sözleşme bulunamadı' }, 404)

    // Check expiry
    if (contract.status === 'pending' && contract.expiresAt && new Date() > new Date(contract.expiresAt)) {
      await updateContract(id, { status: 'expired' })
      return jsonResponse({ ...contract, status: 'expired' })
    }

    return jsonResponse(contract)
  }

  if (req.method === 'PUT') {
    if (!verifyAdmin(req)) return jsonResponse({ error: 'Yetkisiz erişim' }, 401)
    const contract = await getContract(id)
    if (!contract) return jsonResponse({ error: 'Sözleşme bulunamadı' }, 404)

    const body = await req.json()
    const { status } = body
    if (status) {
      if (status === 'signed' && contract.status === 'pending') {
        // Physical signing means we don't have digital signature data, but we process it as signed
        const allValues = {
          öğrenci_adı: contract.studentName,
          imza_tarihi: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }),
          ...(contract.prefilledFields || {}),
        }
        const finalHtml = fillPlaceholders(contract.templateHtml, allValues)

        const updated = await updateContract(id, {
          status: 'signed',
          finalHtml,
          signedAt: new Date().toISOString(),
          signatureData: null, // No digital signature
          audit: {
            ...(contract.audit || {}),
            signedAt: new Date().toISOString(),
            method: 'Manuel (Fiziki İmzalandı)'
          }
        })
        return jsonResponse(updated)
      }
      const updated = await updateContract(id, { status })
      return jsonResponse(updated)
    }
    return jsonResponse({ error: 'Gerekli alanlar eksik' }, 400)
  }

  if (req.method === 'PATCH') {
    const contract = await getContract(id)
    if (!contract) return jsonResponse({ error: 'Sözleşme bulunamadı' }, 404)

    // Check expiry
    if (contract.status === 'pending' && contract.expiresAt && new Date() > new Date(contract.expiresAt)) {
      await updateContract(id, { status: 'expired' })
      return jsonResponse({ error: 'Sözleşme süresi dolmuş' }, 410)
    }

    if (contract.status === 'signed') {
      return jsonResponse({ error: 'Bu sözleşme zaten imzalanmış' }, 400)
    }

    const body = await req.json()
    const { status, signatureData, filledFields } = body

    if (status === 'signed') {
      // Merge all values and render final HTML
      const allValues = {
        öğrenci_adı: contract.studentName,
        imza_tarihi: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }),
        ...(contract.prefilledFields || {}),
        ...(filledFields || {}),
      }
      const finalHtml = fillPlaceholders(contract.templateHtml, allValues)

      // Audit info
      const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown'
      const userAgent = req.headers.get('user-agent') || 'unknown'

      const updated = await updateContract(id, {
        status: 'signed',
        signatureData,
        filledFields: filledFields || {},
        finalHtml,
        signedAt: new Date().toISOString(),
        audit: {
          ...(contract.audit || {}),
          signedAt: new Date().toISOString(),
          ip,
          userAgent,
        },
      })

      console.log(`✅ Sözleşme imzalandı: ${contract.studentName} (${contract.contractLabel})`)

      return jsonResponse(updated)
    }

    return jsonResponse({ error: 'Geçersiz güncelleme' }, 400)
  }

  if (req.method === 'DELETE') {
    if (!verifyAdmin(req)) return jsonResponse({ error: 'Yetkisiz erişim' }, 401)
    const contract = await getContract(id)
    if (!contract) return jsonResponse({ error: 'Sözleşme bulunamadı' }, 404)
    await deleteContract(id)
    console.log(`🗑️ Sözleşme silindi: ${contract.studentName} (${contract.contractLabel})`)
    return jsonResponse({ success: true })
  }

  return jsonResponse({ error: 'Method not allowed' }, 405)
}
