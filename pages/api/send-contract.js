// pages/api/send-contract.js
// Create contract and return signing link (no email) — PROTECTED
import { v4 as uuid } from 'uuid'
import { saveContract, renderContractHtml, getFieldsForVariant, getTemplate } from '../../lib/contracts'
import { verifyAdmin } from '../../lib/auth'

export const config = { runtime: 'edge' }

export default async function handler(req) {
  if (req.method !== 'POST') {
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

  const body = await req.json()
  const {
    studentName,
    studentEmail,
    packageKey,
    subPackage,
    ageVariant,
    services,
    pricing,
    installments,
    prefilledFields,
    extras,
    ekHizmetler,
    adminFee,
    dogrudanOdeme,
    danismanAdi,
    message,
    expiresInDays = 30,
  } = body

  if (!studentName || !studentEmail || !packageKey) {
    return new Response(JSON.stringify({ error: 'studentName, studentEmail ve packageKey gereklidir.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const template = getTemplate(packageKey)
  if (!template) {
    return new Response(JSON.stringify({ error: `Geçersiz paket türü: ${packageKey}` }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const contractId = uuid()

  const renderData = {
    ageVariant: ageVariant || '18+',
    subPackage: subPackage || '',
    services: services || template.defaultServices,
    pricing: pricing || null,
    installments: installments || [],
    extras: extras || {},
    ekHizmetler: ekHizmetler || [],
    adminFee: adminFee || null,
    dogrudanOdeme: dogrudanOdeme || null,
    contractId: contractId,
  }

  const templateHtml = renderContractHtml(packageKey, renderData)
  const fields = getFieldsForVariant(ageVariant || '18+')

  const expiresAt = new Date()
  expiresAt.setDate(expiresAt.getDate() + (expiresInDays || 30))

  const allPrefilled = {
    ...(prefilledFields || {}),
    ...(extras || {}),
    öğrenci_adı: studentName,
    imza_tarihi: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }),
  }

  const contract = await saveContract(contractId, {
    studentName,
    studentEmail,
    packageKey,
    subPackage,
    ageVariant: ageVariant || '18+',
    contractLabel: template.label + (subPackage ? ` (${template.subPackages?.find(s => s.key === subPackage)?.label || subPackage})` : ''),
    templateHtml,
    fields,
    services: renderData.services,
    pricing: renderData.pricing,
    installments: renderData.installments,
    prefilledFields: allPrefilled,
    extras: extras || {},
    danismanAdi: danismanAdi || '',
    message,
    status: 'pending',
    expiresAt: expiresAt.toISOString(),
    audit: { sentAt: new Date().toISOString() },
  })

  const host = req.headers.get('host')
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || `https://${host}`
  const signingLink = `${baseUrl}/sign/${contractId}`

  console.log(`✅ Sözleşme oluşturuldu: ${contract.contractLabel} → ${studentName}`)
  console.log(`🔗 ${signingLink}`)

  return new Response(JSON.stringify({
    contractId,
    signingLink,
    status: 'created',
    contractLabel: contract.contractLabel,
  }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}
