use std::fs;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use chrono::Utc;
use rusqlite::{params, Connection, OptionalExtension};
use serde_json::{json, Value};

use crate::models::CloudResponse;

const MAX_BACKUPS_PER_TENANT: i64 = 20;

#[derive(Clone)]
pub struct Database {
    conn: Arc<Mutex<Connection>>,
    db_path: PathBuf,
}

impl Database {
    pub fn open_and_init(path: &Path) -> Result<Self, String> {
        if let Some(parent) = path.parent() {
            if !parent.as_os_str().is_empty() {
                fs::create_dir_all(parent)
                    .map_err(|e| format!("Gagal membuat folder database: {e}"))?;
            }
        }

        let conn = Connection::open(path)
            .map_err(|e| format!("Gagal membuka SQLite {}: {e}", path.display()))?;

        conn.busy_timeout(Duration::from_millis(5000))
            .map_err(|e| format!("Gagal mengatur busy_timeout SQLite: {e}"))?;

        conn.execute_batch(
            "
            PRAGMA journal_mode = WAL;
            PRAGMA synchronous = NORMAL;
            PRAGMA temp_store = MEMORY;
            PRAGMA foreign_keys = ON;

            CREATE TABLE IF NOT EXISTS school_states (
                tenant_id TEXT PRIMARY KEY,
                revision INTEGER NOT NULL DEFAULT 0,
                school_tenant_id TEXT NOT NULL DEFAULT '',
                is_seed INTEGER NOT NULL DEFAULT 0,
                payload_json TEXT NOT NULL,
                updated_at_ms INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS school_accounts (
                tenant_id TEXT PRIMARY KEY,
                payload_json TEXT NOT NULL,
                updated_at_ms INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS state_backups (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                tenant_id TEXT NOT NULL,
                revision INTEGER NOT NULL,
                payload_json TEXT NOT NULL,
                created_at_ms INTEGER NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_state_backups_tenant_created
                ON state_backups(tenant_id, id DESC);
            ",
        )
        .map_err(|e| format!("Gagal inisialisasi skema SQLite: {e}"))?;

        Ok(Self {
            conn: Arc::new(Mutex::new(conn)),
            db_path: path.to_path_buf(),
        })
    }

    pub fn load_database(&self, tenant_id: &str) -> CloudResponse {
        let guard = match self.conn.lock() {
            Ok(g) => g,
            Err(e) => return CloudResponse::err(format!("DB lock error: {e}")),
        };

        let res: Result<Option<String>, rusqlite::Error> = guard
            .query_row(
                "SELECT payload_json FROM school_states WHERE tenant_id = ?1",
                params![tenant_id],
                |row| row.get(0),
            )
            .optional();

        match res {
            Ok(Some(content)) if !content.trim().is_empty() && content.trim() != "{}" => {
                CloudResponse {
                    ok: true,
                    found: Some(true),
                    data: Some(Value::String(content)),
                    ..Default::default()
                }
            }
            Ok(_) => CloudResponse {
                ok: true,
                found: Some(false),
                data: Some(Value::Null),
                ..Default::default()
            },
            Err(e) => CloudResponse::err(format!("Gagal membaca database: {e}")),
        }
    }

    pub fn save_database(
        &self,
        tenant_id: &str,
        raw_json: &str,
        force_overwrite: bool,
    ) -> CloudResponse {
        if raw_json.trim().is_empty() {
            return CloudResponse::err("Payload kosong");
        }

        let mut parsed: Value = match serde_json::from_str(raw_json) {
            Ok(v) => v,
            Err(e) => return CloudResponse::err(format!("JSON tidak valid: {e}")),
        };

        let Some(parsed_obj) = parsed.as_object_mut() else {
            return CloudResponse::err("Struktur data bukan objek JSON");
        };

        if !parsed_obj.contains_key("studentsByClass") {
            return CloudResponse::err("Struktur data tidak valid (studentsByClass hilang)");
        }

        let mut guard = match self.conn.lock() {
            Ok(g) => g,
            Err(e) => return CloudResponse::err(format!("DB lock error: {e}")),
        };

        let tx = match guard.transaction() {
            Ok(t) => t,
            Err(e) => return CloudResponse::err(format!("Gagal memulai transaksi DB: {e}")),
        };

        let existing_row: Option<String> = tx
            .query_row(
                "SELECT payload_json FROM school_states WHERE tenant_id = ?1",
                params![tenant_id],
                |row| row.get(0),
            )
            .optional()
            .unwrap_or(None);

        let mut existing_rev: i64 = 0;

        if let Some(existing_content) = existing_row {
            let trimmed = existing_content.trim();
            if !trimmed.is_empty() && trimmed != "{}" {
                if let Ok(existing_val) = serde_json::from_str::<Value>(trimmed) {
                    if let Some(existing_obj) = existing_val.as_object() {
                        if existing_obj.contains_key("studentsByClass") {
                            existing_rev = existing_obj
                                .get("_revision")
                                .and_then(|v| v.as_i64())
                                .unwrap_or(0);
                            let incoming_base_rev = parsed_obj
                                .get("_baseRevision")
                                .and_then(|v| v.as_i64())
                                .unwrap_or(0);
                            let existing_is_seed = existing_obj
                                .get("_isDefaultSeedData")
                                .and_then(|v| v.as_bool())
                                .unwrap_or(false);
                            let incoming_is_seed = parsed_obj
                                .get("_isDefaultSeedData")
                                .and_then(|v| v.as_bool())
                                .unwrap_or(false);
                            let existing_school_tenant = existing_obj
                                .get("_schoolTenantId")
                                .and_then(|v| v.as_str())
                                .unwrap_or("")
                                .trim();
                            let incoming_school_tenant = parsed_obj
                                .get("_schoolTenantId")
                                .and_then(|v| v.as_str())
                                .unwrap_or("")
                                .trim();

                            if !force_overwrite && !existing_is_seed && incoming_is_seed {
                                return CloudResponse {
                                    ok: false,
                                    conflict: Some(true),
                                    reason: Some("SEED_BLOCKED".to_string()),
                                    server_revision: Some(existing_rev),
                                    server_data: Some(existing_content),
                                    ..Default::default()
                                };
                            }

                            if !force_overwrite
                                && !existing_is_seed
                                && !incoming_is_seed
                                && !existing_school_tenant.is_empty()
                                && !incoming_school_tenant.is_empty()
                                && existing_school_tenant != incoming_school_tenant
                            {
                                return CloudResponse {
                                    ok: false,
                                    conflict: Some(true),
                                    reason: Some("SCHOOL_MISMATCH".to_string()),
                                    server_revision: Some(existing_rev),
                                    error: Some(format!(
                                        "Server database ini milik sekolah lain ({existing_school_tenant})."
                                    )),
                                    ..Default::default()
                                };
                            }

                            if !force_overwrite
                                && existing_rev > 0
                                && incoming_base_rev < existing_rev
                            {
                                return CloudResponse {
                                    ok: false,
                                    conflict: Some(true),
                                    reason: Some("NEWER_ON_SERVER".to_string()),
                                    server_revision: Some(existing_rev),
                                    server_data: Some(existing_content),
                                    ..Default::default()
                                };
                            }

                            if !existing_is_seed {
                                let now_ms = Utc::now().timestamp_millis();
                                let _ = tx.execute(
                                    "INSERT INTO state_backups (tenant_id, revision, payload_json, created_at_ms)
                                     VALUES (?1, ?2, ?3, ?4)",
                                    params![tenant_id, existing_rev, existing_content, now_ms],
                                );
                                let _ = tx.execute(
                                    "DELETE FROM state_backups
                                     WHERE tenant_id = ?1
                                       AND id NOT IN (
                                           SELECT id FROM state_backups
                                           WHERE tenant_id = ?1
                                           ORDER BY id DESC
                                           LIMIT ?2
                                       )",
                                    params![tenant_id, MAX_BACKUPS_PER_TENANT],
                                );
                            }
                        }
                    }
                }
            }
        }

        let new_rev = existing_rev + 1;
        let now_ms = Utc::now().timestamp_millis();
        parsed_obj.insert("_revision".to_string(), json!(new_rev));
        parsed_obj.insert("_savedAt".to_string(), json!(now_ms));

        let school_tenant = parsed_obj
            .get("_schoolTenantId")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .trim()
            .to_string();
        let is_seed_int: i64 = if parsed_obj
            .get("_isDefaultSeedData")
            .and_then(|v| v.as_bool())
            .unwrap_or(false)
        {
            1
        } else {
            0
        };

        let serialized = match serde_json::to_string(&parsed) {
            Ok(s) => s,
            Err(e) => return CloudResponse::err(format!("Gagal serialisasi JSON: {e}")),
        };

        if let Err(e) = tx.execute(
            "INSERT INTO school_states (tenant_id, revision, school_tenant_id, is_seed, payload_json, updated_at_ms)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)
             ON CONFLICT(tenant_id) DO UPDATE SET
                 revision = excluded.revision,
                 school_tenant_id = excluded.school_tenant_id,
                 is_seed = excluded.is_seed,
                 payload_json = excluded.payload_json,
                 updated_at_ms = excluded.updated_at_ms",
            params![
                tenant_id,
                new_rev,
                school_tenant,
                is_seed_int,
                serialized,
                now_ms
            ],
        ) {
            return CloudResponse::err(format!("Gagal menyimpan ke SQLite: {e}"));
        }

        if let Err(e) = tx.commit() {
            return CloudResponse::err(format!("Gagal commit transaksi DB: {e}"));
        }

        CloudResponse {
            ok: true,
            revision: Some(new_rev),
            updated_at: Some(Value::String(Utc::now().to_rfc3339())),
            file_id: Some(format!("sqlite:{tenant_id}")),
            ..Default::default()
        }
    }

    pub fn restore_backup(&self, tenant_id: &str) -> CloudResponse {
        let guard = match self.conn.lock() {
            Ok(g) => g,
            Err(e) => return CloudResponse::err(format!("DB lock error: {e}")),
        };

        let res: Result<Option<String>, rusqlite::Error> = guard
            .query_row(
                "SELECT payload_json FROM state_backups
                 WHERE tenant_id = ?1
                 ORDER BY id DESC
                 LIMIT 1",
                params![tenant_id],
                |row| row.get(0),
            )
            .optional();

        match res {
            Ok(Some(content)) if !content.trim().is_empty() && content.trim() != "{}" => {
                CloudResponse {
                    ok: true,
                    found: Some(true),
                    data: Some(Value::String(content)),
                    ..Default::default()
                }
            }
            Ok(_) => CloudResponse {
                ok: true,
                found: Some(false),
                data: Some(Value::Null),
                ..Default::default()
            },
            Err(e) => CloudResponse::err(format!("Gagal membaca backup DB: {e}")),
        }
    }

    pub fn load_accounts(&self, tenant_id: &str) -> CloudResponse {
        let guard = match self.conn.lock() {
            Ok(g) => g,
            Err(e) => return CloudResponse::err(format!("DB lock error: {e}")),
        };

        let res: Result<Option<(String, i64)>, rusqlite::Error> = guard
            .query_row(
                "SELECT payload_json, updated_at_ms FROM school_accounts WHERE tenant_id = ?1",
                params![tenant_id],
                |row| Ok((row.get(0)?, row.get(1)?)),
            )
            .optional();

        match res {
            Ok(Some((content, updated_at_ms))) => {
                let trimmed = content.trim();
                let found = !trimmed.is_empty() && trimmed != "[]";
                CloudResponse {
                    ok: true,
                    found: Some(found),
                    data: if found {
                        Some(Value::String(content))
                    } else {
                        Some(Value::Null)
                    },
                    updated_at: Some(json!(updated_at_ms)),
                    ..Default::default()
                }
            }
            Ok(None) => CloudResponse {
                ok: true,
                found: Some(false),
                data: Some(Value::Null),
                updated_at: Some(json!(0)),
                ..Default::default()
            },
            Err(e) => CloudResponse::err(format!("Gagal memuat akun: {e}")),
        }
    }

    pub fn save_accounts(&self, tenant_id: &str, raw_json: &str) -> CloudResponse {
        if raw_json.trim().is_empty() {
            return CloudResponse::err("Payload akun kosong");
        }

        let parsed: Value = match serde_json::from_str(raw_json) {
            Ok(v) => v,
            Err(e) => return CloudResponse::err(format!("JSON akun tidak valid: {e}")),
        };

        let Some(arr) = parsed.as_array() else {
            return CloudResponse::err("Daftar akun tidak valid");
        };

        let has_admin = arr.iter().any(|item| {
            item.as_object()
                .and_then(|o| o.get("username"))
                .and_then(|u| u.as_str())
                .map(|u| u == "admin")
                .unwrap_or(false)
        });

        if arr.is_empty() || !has_admin {
            return CloudResponse::err("Daftar akun tidak valid (akun admin wajib ada)");
        }

        let guard = match self.conn.lock() {
            Ok(g) => g,
            Err(e) => return CloudResponse::err(format!("DB lock error: {e}")),
        };

        let now_ms = Utc::now().timestamp_millis();
        match guard.execute(
            "INSERT INTO school_accounts (tenant_id, payload_json, updated_at_ms)
             VALUES (?1, ?2, ?3)
             ON CONFLICT(tenant_id) DO UPDATE SET
                 payload_json = excluded.payload_json,
                 updated_at_ms = excluded.updated_at_ms",
            params![tenant_id, raw_json, now_ms],
        ) {
            Ok(_) => CloudResponse {
                ok: true,
                updated_at: Some(json!(now_ms)),
                ..Default::default()
            },
            Err(e) => CloudResponse::err(format!("Gagal menyimpan akun: {e}")),
        }
    }

    pub fn get_health_stats(&self) -> (i64, i64, u64) {
        let (tenants, backups) = match self.conn.lock() {
            Ok(guard) => {
                let t = guard
                    .query_row("SELECT COUNT(*) FROM school_states", [], |r| r.get::<_, i64>(0))
                    .unwrap_or(0);
                let b = guard
                    .query_row("SELECT COUNT(*) FROM state_backups", [], |r| r.get::<_, i64>(0))
                    .unwrap_or(0);
                (t, b)
            }
            Err(_) => (0, 0),
        };

        let size_bytes = fs::metadata(&self.db_path).map(|m| m.len()).unwrap_or(0);
        (tenants, backups, size_bytes)
    }
}
