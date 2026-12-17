CREATE TABLE auth_sessions (
  id TEXT NOT NULL,
  realm_id TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('user', 'guest', 'service')),
  token_digest TEXT NOT NULL UNIQUE,
  revision INTEGER NOT NULL CHECK (revision > 0),
  issued_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  idle_timeout_ms INTEGER NOT NULL,
  renew_after_ms INTEGER NOT NULL,
  last_active_at INTEGER NOT NULL,
  renewed_at INTEGER NOT NULL,
  authenticated_at INTEGER,
  assurance TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(assurance) AND json_type(assurance) = 'array'),
  revoked_at INTEGER,
  PRIMARY KEY (realm_id, id)
);
CREATE INDEX auth_sessions_realm_subject_idx ON auth_sessions (realm_id, subject_id);
CREATE TABLE accounts(id TEXT PRIMARY KEY REFERENCES owners(id),email TEXT UNIQUE,password_hash TEXT,password_salt TEXT,password_scheme TEXT,credential_state TEXT NOT NULL CHECK(credential_state IN('active','activation_required')),is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN(0,1)),created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
CREATE TABLE account_claims(token_digest TEXT PRIMARY KEY,account_id TEXT NOT NULL REFERENCES accounts(id),expires_at INTEGER NOT NULL,consumed_at INTEGER);
CREATE TABLE external_identities(source TEXT NOT NULL,subject TEXT NOT NULL,account_id TEXT NOT NULL REFERENCES accounts(id),PRIMARY KEY(source,subject));
CREATE TABLE local_import_runs(id TEXT PRIMARY KEY,digest TEXT NOT NULL,applied_at TEXT NOT NULL);
CREATE TABLE account_attempts(key TEXT PRIMARY KEY,window_start INTEGER NOT NULL,failures INTEGER NOT NULL);
CREATE TABLE team_profiles(owner_id TEXT PRIMARY KEY REFERENCES owners(id),description TEXT,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
CREATE TABLE categories(game_id TEXT NOT NULL REFERENCES games(id),resource_type TEXT NOT NULL,slug TEXT NOT NULL,name TEXT NOT NULL,description TEXT NOT NULL,icon TEXT NOT NULL,PRIMARY KEY(game_id,resource_type,slug));
CREATE TABLE resource_categories(resource_id TEXT NOT NULL,game_id TEXT NOT NULL,resource_type TEXT NOT NULL,slug TEXT NOT NULL,PRIMARY KEY(resource_id,slug),FOREIGN KEY(resource_id,game_id) REFERENCES resources(id,game_id),FOREIGN KEY(game_id,resource_type,slug) REFERENCES categories(game_id,resource_type,slug));
INSERT INTO categories VALUES('minecraft','mod','adventure','Adventure','Adventure resources','Compass'),('minecraft','mod','utility','Utility','Utility resources','Wrench'),('hytale','mod','world','World','World resources','Globe'),('hytale','plugin','utility','Utility','Server utilities','Wrench');
