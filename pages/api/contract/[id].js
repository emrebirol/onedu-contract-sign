// pages/api/contract/[id].js
// GET: fetch contract details
// PATCH: sign the contract
// PUT: admin update (renew, manual sign, edit contract details)
// DELETE: remove contract
import { getContract, updateContract, deleteContract, fillPlaceholders, renderContractHtml, getFieldsForVariant, getTemplate } from '../../../lib/contracts'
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
    const { action, status } = body

    // ── Renew: reset expired/pending contract with new expiry ──
    if (action === 'renew') {
      if (contract.status === 'signed') {
        return jsonResponse({ error: 'İmzalanmış sözleşme yenilenemez' }, 400)
      }
      const expiresInDays = body.expiresInDays || 30
      const expiresAt = new Date()
      expiresAt.setDate(expiresAt.getDate() + expiresInDays)

      const updated = await updateContract(id, {
        status: 'pending',
        expiresAt: expiresAt.toISOString(),
        audit: {
          ...(contract.audit || {}),
          renewedAt: new Date().toISOString(),
          renewDays: expiresInDays,
        },
      })
      console.log(`🔄 Sözleşme yenilendi: ${contract.studentName} (${contract.contractLabel}) → +${expiresInDays} gün`)
      return jsonResponse(updated)
    }

    // ── Edit: update contract details (services, pricing, etc.) ──
    if (action === 'edit') {
      if (contract.status === 'signed') {
        return jsonResponse({ error: 'İmzalanmış sözleşme düzenlenemez' }, 400)
      }

      const {
        services,
        pricing,
        installments,
        ekHizmetler,
        adminFee,
        dogrudanOdeme,
        extras,
        message,
        danismanAdi,
        ageVariant,
        subPackage,
      } = body

      // Re-render template HTML with updated data
      const template = getTemplate(contract.packageKey)
      if (!template) {
        return jsonResponse({ error: 'Şablon bulunamadı' }, 400)
      }

      const renderData = {
        ageVariant: ageVariant || contract.ageVariant || '18+',
        subPackage: subPackage !== undefined ? subPackage : contract.subPackage || '',
        services: services || contract.services,
        pricing: pricing || contract.pricing,
        installments: installments || contract.installments,
        extras: extras || contract.extras,
        ekHizmetler: ekHizmetler || contract.ekHizmetler,
        adminFee: adminFee !== undefined ? adminFee : contract.adminFee,
        dogrudanOdeme: dogrudanOdeme !== undefined ? dogrudanOdeme : contract.dogrudanOdeme,
        contractId: id,
      }

      const templateHtml = renderContractHtml(contract.packageKey, renderData)
      const fields = getFieldsForVariant(renderData.ageVariant)

      // Rebuild prefilled fields
      const allPrefilled = {
        ...(contract.prefilledFields || {}),
        ...(extras || contract.extras || {}),
        öğrenci_adı: contract.studentName,
        imza_tarihi: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }),
      }

      // Build updated contractLabel if subPackage changed
      let contractLabel = contract.contractLabel
      if (subPackage !== undefined && subPackage !== contract.subPackage) {
        contractLabel = template.label + (subPackage ? ` (${template.subPackages?.find(s => s.key === subPackage)?.label || subPackage})` : '')
      }

      const updatePayload = {
        templateHtml,
        fields,
        prefilledFields: allPrefilled,
        contractLabel,
        audit: {
          ...(contract.audit || {}),
          editedAt: new Date().toISOString(),
        },
      }

      // Only update fields that were actually sent
      if (services !== undefined) updatePayload.services = services
      if (pricing !== undefined) updatePayload.pricing = pricing
      if (installments !== undefined) updatePayload.installments = installments
      if (ekHizmetler !== undefined) updatePayload.ekHizmetler = ekHizmetler
      if (adminFee !== undefined) updatePayload.adminFee = adminFee
      if (dogrudanOdeme !== undefined) updatePayload.dogrudanOdeme = dogrudanOdeme
      if (extras !== undefined) updatePayload.extras = extras
      if (message !== undefined) updatePayload.message = message
      if (danismanAdi !== undefined) updatePayload.danismanAdi = danismanAdi
      if (ageVariant !== undefined) updatePayload.ageVariant = ageVariant
      if (subPackage !== undefined) updatePayload.subPackage = subPackage

      const updated = await updateContract(id, updatePayload)
      console.log(`✏️ Sözleşme düzenlendi: ${contract.studentName} (${contract.contractLabel})`)
      return jsonResponse(updated)
    }

    // ── Status change: manual sign ──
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
