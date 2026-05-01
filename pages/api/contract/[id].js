// pages/api/contract/[id].js
// GET: fetch contract details
// PATCH: sign the contract
// DELETE: remove contract
import { getContract, updateContract, deleteContract, fillPlaceholders } from '../../../lib/contracts'
import { verifyAdmin } from '../../../lib/auth'

export const config = { runtime: 'edge' }

export default async function handler(req, res) {
  const { id } = req.query

  if (req.method === 'GET') {
    const contract = await getContract(id)
    if (!contract) return res.status(404).json({ error: 'Sözleşme bulunamadı' })

    // Check expiry
    if (contract.status === 'pending' && contract.expiresAt && new Date() > new Date(contract.expiresAt)) {
      await updateContract(id, { status: 'expired' })
      return res.status(200).json({ ...contract, status: 'expired' })
    }

    return res.status(200).json(contract)
  }

  if (req.method === 'PUT') {
    if (!verifyAdmin(req)) return res.status(401).json({ error: 'Yetkisiz erişim' })
    const contract = await getContract(id)
    if (!contract) return res.status(404).json({ error: 'Sözleşme bulunamadı' })

    const { status } = req.body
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
        return res.status(200).json(updated)
      }
      const updated = await updateContract(id, { status })
      return res.status(200).json(updated)
    }
    return res.status(400).json({ error: 'Gerekli alanlar eksik' })
  }

  if (req.method === 'PATCH') {
    const contract = await getContract(id)
    if (!contract) return res.status(404).json({ error: 'Sözleşme bulunamadı' })

    // Check expiry
    if (contract.status === 'pending' && contract.expiresAt && new Date() > new Date(contract.expiresAt)) {
      await updateContract(id, { status: 'expired' })
      return res.status(410).json({ error: 'Sözleşme süresi dolmuş' })
    }

    if (contract.status === 'signed') {
      return res.status(400).json({ error: 'Bu sözleşme zaten imzalanmış' })
    }

    const { status, signatureData, filledFields } = req.body

    if (status === 'signed') {
      // Merge all values and render final HTML
      const allValues = {
        öğrenci_adı: contract.studentName,
        imza_tarihi: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }),
        ...(contract.prefilledFields || {}),
        ...(filledFields || {}),
      }
      const finalHtml = fillPlaceholders(contract.templateHtml, allValues)

      // Audit info (support both Web API Headers and Node.js headers)
      const h = req.headers
      const getH = (name) => typeof h.get === 'function' ? h.get(name) : h[name]
      const ip = getH('x-forwarded-for') || getH('x-real-ip') || req.connection?.remoteAddress || 'unknown'
      const userAgent = getH('user-agent') || 'unknown'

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

      return res.status(200).json(updated)
    }

    return res.status(400).json({ error: 'Geçersiz güncelleme' })
  }

  if (req.method === 'DELETE') {
    if (!verifyAdmin(req)) return res.status(401).json({ error: 'Yetkisiz erişim' })
    const contract = await getContract(id)
    if (!contract) return res.status(404).json({ error: 'Sözleşme bulunamadı' })
    await deleteContract(id)
    console.log(`🗑️ Sözleşme silindi: ${contract.studentName} (${contract.contractLabel})`)
    return res.status(200).json({ success: true })
  }

  return res.status(405).json({ error: 'Method not allowed' })
}
