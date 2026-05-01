-- Sözleşme tablosu
CREATE TABLE IF NOT EXISTS contracts (
  id TEXT PRIMARY KEY,
  student_name TEXT NOT NULL,
  student_email TEXT,
  package_key TEXT NOT NULL,
  sub_package TEXT,
  age_variant TEXT DEFAULT '18+',
  contract_label TEXT,
  status TEXT DEFAULT 'pending',
  template_html TEXT,
  final_html TEXT,
  fields TEXT, -- JSON
  services TEXT, -- JSON
  pricing TEXT, -- JSON
  installments TEXT, -- JSON
  prefilled_fields TEXT, -- JSON
  extras TEXT, -- JSON
  ek_hizmetler TEXT, -- JSON
  admin_fee TEXT, -- JSON
  dogrudan_odeme TEXT, -- JSON
  danisman_adi TEXT,
  message TEXT,
  signature_data TEXT,
  filled_fields TEXT, -- JSON
  expires_at TEXT,
  signed_at TEXT,
  created_at TEXT NOT NULL,
  audit TEXT -- JSON
);

-- Hızlı sorgular için indexler
CREATE INDEX IF NOT EXISTS idx_contracts_status ON contracts(status);
CREATE INDEX IF NOT EXISTS idx_contracts_created_at ON contracts(created_at);
CREATE INDEX IF NOT EXISTS idx_contracts_package_key ON contracts(package_key);
