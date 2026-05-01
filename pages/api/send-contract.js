// pages/api/send-contract.js
// Create contract and return signing link (no email) — PROTECTED
import { v4 as uuid } from 'uuid'
import { saveContract, renderContractHtml, getFieldsForVariant, getTemplate } from '../../lib/contracts'
import { verifyAdmin } from '../../lib/auth'

export const config = { runtime: 'edge' }

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  if (!verifyAdmin(req)) return res.status(401).json({ error: 'Yetkisiz erişim' })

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
  } = req.body

  if (!studentName || !studentEmail || !packageKey) {
    return res.status(400).json({ error: 'studentName, studentEmail ve packageKey gereklidir.' })
  }

  const template = getTemplate(packageKey)
  if (!template) {
    return res.status(400).json({ error: `Geçersiz paket türü: ${packageKey}` })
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

  const host = typeof req.headers.get === 'function' ? req.headers.get('host') : req.headers.host
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || `https://${host}`
  const signingLink = `${baseUrl}/sign/${contractId}`

  console.log(`✅ Sözleşme oluşturuldu: ${contract.contractLabel} → ${studentName}`)
  console.log(`🔗 ${signingLink}`)

  res.status(200).json({
    contractId,
    signingLink,
    status: 'created',
    contractLabel: contract.contractLabel,
  })
}
