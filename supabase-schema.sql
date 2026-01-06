-- TripLedger - Schema SQL pour Supabase

-- Table des voyages
CREATE TABLE trips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  group_id TEXT NOT NULL,
  created_by TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  currency TEXT DEFAULT 'JPY',
  is_premium BOOLEAN DEFAULT FALSE
);

-- Table des membres
CREATE TABLE members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID REFERENCES trips(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  avatar_url TEXT,
  UNIQUE(trip_id, user_id)
);

-- Table des dépenses
CREATE TABLE expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID REFERENCES trips(id) ON DELETE CASCADE,
  paid_by TEXT NOT NULL,
  amount NUMERIC(10, 2) NOT NULL,
  description TEXT NOT NULL,
  category TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Table des répartitions (pour gestion avancée)
CREATE TABLE splits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_id UUID REFERENCES expenses(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  amount NUMERIC(10, 2) NOT NULL
);

-- Activer Row Level Security
ALTER TABLE trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE members ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE splits ENABLE ROW LEVEL SECURITY;

-- Policies (lecture et écriture publiques pour simplicité en développement)
-- ⚠️ À SÉCURISER en production avec des policies basées sur l'auth

CREATE POLICY "Enable read for all" ON trips FOR SELECT USING (true);
CREATE POLICY "Enable insert for all" ON trips FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update for all" ON trips FOR UPDATE USING (true);

CREATE POLICY "Enable read for all" ON members FOR SELECT USING (true);
CREATE POLICY "Enable insert for all" ON members FOR INSERT WITH CHECK (true);

CREATE POLICY "Enable read for all" ON expenses FOR SELECT USING (true);
CREATE POLICY "Enable insert for all" ON expenses FOR INSERT WITH CHECK (true);

CREATE POLICY "Enable read for all" ON splits FOR SELECT USING (true);
CREATE POLICY "Enable insert for all" ON splits FOR INSERT WITH CHECK (true);

-- Index pour améliorer les performances
CREATE INDEX idx_trips_group_id ON trips(group_id);
CREATE INDEX idx_expenses_trip_id ON expenses(trip_id);
CREATE INDEX idx_members_trip_id ON members(trip_id);
CREATE INDEX idx_splits_expense_id ON splits(expense_id);
