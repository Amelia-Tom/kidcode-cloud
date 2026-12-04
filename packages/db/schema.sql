DO $$ BEGIN
  CREATE ROLE kidcode_app NOLOGIN NOSUPERUSER NOBYPASSRLS;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE TABLE IF NOT EXISTS tenant (
  id text PRIMARY KEY, name text NOT NULL, version bigint NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS entity (
  tenant_id text NOT NULL REFERENCES tenant(id),
  id uuid NOT NULL,
  kind text NOT NULL,
  data jsonb NOT NULL CHECK (jsonb_typeof(data) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id,id)
);
ALTER TABLE entity DROP CONSTRAINT IF EXISTS entity_kind_check;
ALTER TABLE entity ADD CONSTRAINT entity_kind_check CHECK
  (kind IN ('lead','student','course','class','session','order','attendance','feedback','leave','exercise','assignment','submission','scheduleChange'));
CREATE INDEX IF NOT EXISTS entity_kind_idx ON entity (tenant_id,kind,created_at DESC);
CREATE TABLE IF NOT EXISTS ledger (
  tenant_id text NOT NULL REFERENCES tenant(id),
  id uuid NOT NULL,
  student_id uuid NOT NULL,
  reference_id uuid NOT NULL,
  units integer NOT NULL CHECK (units <> 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id,id),
  UNIQUE (tenant_id,student_id,reference_id),
  FOREIGN KEY (tenant_id,student_id) REFERENCES entity(tenant_id,id),
  FOREIGN KEY (tenant_id,reference_id) REFERENCES entity(tenant_id,id)
);
CREATE TABLE IF NOT EXISTS journal (
  tenant_id text NOT NULL REFERENCES tenant(id),
  request_id uuid NOT NULL,
  actor text NOT NULL,
  action text NOT NULL,
  fingerprint text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id,request_id)
);
ALTER TABLE tenant ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_scope ON tenant;
CREATE POLICY tenant_scope ON tenant USING (id = current_setting('app.tenant_id',true))
  WITH CHECK (id = current_setting('app.tenant_id',true));
DO $$ DECLARE relation text; BEGIN
  FOREACH relation IN ARRAY ARRAY['entity','ledger','journal'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',relation);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY',relation);
    EXECUTE format('DROP POLICY IF EXISTS tenant_scope ON %I',relation);
    EXECUTE format('CREATE POLICY tenant_scope ON %I USING (tenant_id = current_setting(''app.tenant_id'',true)) WITH CHECK (tenant_id = current_setting(''app.tenant_id'',true))',relation);
  END LOOP;
END $$;
GRANT USAGE ON SCHEMA public TO kidcode_app;
GRANT SELECT, UPDATE (version) ON tenant TO kidcode_app;
GRANT SELECT, INSERT, UPDATE (data) ON entity TO kidcode_app;
GRANT SELECT, INSERT ON ledger, journal TO kidcode_app;
