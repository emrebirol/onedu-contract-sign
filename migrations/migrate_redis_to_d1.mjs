// Migration script: Redis'teki sözleşmeleri D1'e aktar
// Kullanım: node migrations/migrate_redis_to_d1.mjs

import { readFileSync } from 'fs'

const contracts = JSON.parse(readFileSync('./data/contracts_backup.json', 'utf-8'))

console.log(`📦 ${contracts.length} sözleşme D1'e aktarılacak...\n`)

// Generate SQL INSERT statements
const statements = []

for (const c of contracts) {
  const values = [
    c.id,
    c.studentName || '',
    c.studentEmail || '',
    c.packageKey || '',
    c.subPackage || '',
    c.ageVariant || '18+',
    c.contractLabel || '',
    c.status || 'pending',
    c.templateHtml || '',
    c.finalHtml || '',
    JSON.stringify(c.fields || []),
    JSON.stringify(c.services || []),
    JSON.stringify(c.pricing || null),
    JSON.stringify(c.installments || []),
    JSON.stringify(c.prefilledFields || {}),
    JSON.stringify(c.extras || {}),
    JSON.stringify(c.ekHizmetler || []),
    JSON.stringify(c.adminFee || null),
    JSON.stringify(c.dogrudanOdeme || null),
    c.danismanAdi || '',
    c.message || '',
    c.signatureData || '',
    JSON.stringify(c.filledFields || {}),
    c.expiresAt || '',
    c.signedAt || '',
    c.createdAt || new Date().toISOString(),
    JSON.stringify(c.audit || {}),
  ]

  // Escape single quotes for SQL
  const escaped = values.map(v => typeof v === 'string' ? v.replace(/'/g, "''") : v)

  statements.push(
    `INSERT OR REPLACE INTO contracts (id, student_name, student_email, package_key, sub_package, age_variant, contract_label, status, template_html, final_html, fields, services, pricing, installments, prefilled_fields, extras, ek_hizmetler, admin_fee, dogrudan_odeme, danisman_adi, message, signature_data, filled_fields, expires_at, signed_at, created_at, audit) VALUES ('${escaped.join("', '")}');`
  )
}

const sql = statements.join('\n')
const outFile = './migrations/0002_import_contracts.sql'

import { writeFileSync } from 'fs'
writeFileSync(outFile, sql)

console.log(`✅ ${statements.length} INSERT yazıldı → ${outFile}`)
console.log(`   Boyut: ${(Buffer.byteLength(sql) / 1024).toFixed(1)} KB`)
