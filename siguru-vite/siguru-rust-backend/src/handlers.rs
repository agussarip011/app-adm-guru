use std::sync::Arc;
use std::time::Instant;

use axum::extract::{Query, State};
use axum::http::StatusCode;
use axum::Json;
use chrono::Utc;
use serde_json::Value;

use crate::config::AppConfig;
use crate::db::Database;
use crate::models::{CloudQuery, CloudRequest, CloudResponse, HealthResponse};

#[derive(Clone)]
pub struct AppState {
    pub db: Database,
    pub config: Arc<AppConfig>,
    pub http_client: reqwest::Client,
    pub started_at: Instant,
}

fn resolve_tenant(query_tenant: Option<&str>, body_tenant: Option<&str>) -> String {
    let raw = query_tenant
        .filter(|s| !s.trim().is_empty())
        .or_else(|| body_tenant.filter(|s| !s.trim().is_empty()))
        .unwrap_or("default");

    let sanitized: String = raw
        .trim()
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_')
        .take(64)
        .collect();

    if sanitized.is_empty() {
        "default".to_string()
    } else {
        sanitized
    }
}

pub async fn health_handler(State(state): State<AppState>) -> Json<HealthResponse> {
    let db = state.db.clone();
    let (tenant_count, backup_count, db_size_bytes) =
        tokio::task::spawn_blocking(move || db.get_health_stats())
            .await
            .unwrap_or((0, 0, 0));

    Json(HealthResponse {
        ok: true,
        service: "SI-GURU-RUST-API",
        engine: "Axum + SQLite WAL",
        version: "v36-rust-local",
        uptime_seconds: state.started_at.elapsed().as_secs(),
        tenant_count,
        backup_count,
        db_size_bytes,
        server_time: Utc::now().to_rfc3339(),
    })
}

pub async fn cloud_get_handler(
    State(state): State<AppState>,
    Query(query): Query<CloudQuery>,
) -> Json<CloudResponse> {
    if !state.config.verify_token(query.token.as_deref()) {
        return Json(CloudResponse::err("Token API Backend Rust tidak valid."));
    }

    let api_name = query.api.as_deref().unwrap_or("ping").trim();
    let tenant = resolve_tenant(query.tenant.as_deref(), None);

    match api_name {
        "" | "ping" => Json(CloudResponse {
            ok: true,
            service: Some("SI-GURU-RUST-API".to_string()),
            version: Some("v36-rust-local".to_string()),
            timestamp: Some(Utc::now().timestamp_millis()),
            ..Default::default()
        }),
        "loadDatabase" => {
            let db = state.db.clone();
            let resp = tokio::task::spawn_blocking(move || db.load_database(&tenant))
                .await
                .unwrap_or_else(|e| CloudResponse::err(format!("Task error: {e}")));
            Json(resp)
        }
        "loadAccounts" => {
            let db = state.db.clone();
            let resp = tokio::task::spawn_blocking(move || db.load_accounts(&tenant))
                .await
                .unwrap_or_else(|e| CloudResponse::err(format!("Task error: {e}")));
            Json(resp)
        }
        other => Json(CloudResponse::err(format!(
            "Endpoint GET tidak dikenal: {other}"
        ))),
    }
}

pub async fn cloud_post_handler(
    State(state): State<AppState>,
    Query(query): Query<CloudQuery>,
    body_bytes: axum::body::Bytes,
) -> (StatusCode, Json<CloudResponse>) {
    let req: CloudRequest = match serde_json::from_slice(&body_bytes) {
        Ok(r) => r,
        Err(e) => {
            return (
                StatusCode::BAD_REQUEST,
                Json(CloudResponse::err(format!("Body JSON tidak valid: {e}"))),
            )
        }
    };

    if !state.config.verify_token(req.token.as_deref()) {
        return (
            StatusCode::UNAUTHORIZED,
            Json(CloudResponse::err("Token API Backend Rust tidak valid.")),
        );
    }

    let action = req.action.trim().to_string();
    let tenant = resolve_tenant(query.tenant.as_deref(), req.tenant_id.as_deref());

    let response = match action.as_str() {
        "ping" => CloudResponse {
            ok: true,
            service: Some("SI-GURU-RUST-API".to_string()),
            version: Some("v36-rust-local".to_string()),
            timestamp: Some(Utc::now().timestamp_millis()),
            ..Default::default()
        },
        "loadDatabase" => {
            let db = state.db.clone();
            tokio::task::spawn_blocking(move || db.load_database(&tenant))
                .await
                .unwrap_or_else(|e| CloudResponse::err(format!("Task error: {e}")))
        }
        "saveDatabase" => {
            let raw_data = req.data.unwrap_or_default();
            let force = req.force_overwrite.unwrap_or(false);
            let db = state.db.clone();
            tokio::task::spawn_blocking(move || db.save_database(&tenant, &raw_data, force))
                .await
                .unwrap_or_else(|e| CloudResponse::err(format!("Task error: {e}")))
        }
        "restoreBackup" => {
            let db = state.db.clone();
            tokio::task::spawn_blocking(move || db.restore_backup(&tenant))
                .await
                .unwrap_or_else(|e| CloudResponse::err(format!("Task error: {e}")))
        }
        "loadAccounts" => {
            let db = state.db.clone();
            tokio::task::spawn_blocking(move || db.load_accounts(&tenant))
                .await
                .unwrap_or_else(|e| CloudResponse::err(format!("Task error: {e}")))
        }
        "saveAccounts" => {
            let raw_data = req.data.unwrap_or_default();
            let db = state.db.clone();
            tokio::task::spawn_blocking(move || db.save_accounts(&tenant, &raw_data))
                .await
                .unwrap_or_else(|e| CloudResponse::err(format!("Task error: {e}")))
        }
        "geminiProxy" => {
            handle_gemini_proxy(&state, req.req_body.or(req.payload)).await
        }
        _ => CloudResponse::err(format!("Aksi POST tidak dikenal: {action}")),
    };

    (StatusCode::OK, Json(response))
}

async fn handle_gemini_proxy(state: &AppState, raw_req_body: Option<Value>) -> CloudResponse {
    let mut body_val = match raw_req_body {
        Some(Value::String(s)) => match serde_json::from_str::<Value>(&s) {
            Ok(v) => v,
            Err(e) => return CloudResponse::err(format!("Payload Gemini JSON tidak valid: {e}")),
        },
        Some(v @ Value::Object(_)) => v,
        _ => return CloudResponse::err("Payload reqBody Gemini kosong."),
    };

    let Some(obj) = body_val.as_object_mut() else {
        return CloudResponse::err("Payload Gemini harus berupa objek JSON.");
    };

    let fallback_key = obj
        .remove("_fallbackKey")
        .and_then(|v| v.as_str().map(|s| s.trim().to_string()))
        .unwrap_or_default();

    let api_key = if !state.config.gemini_api_key.is_empty() {
        state.config.gemini_api_key.clone()
    } else {
        fallback_key
    };

    if api_key.is_empty() {
        return CloudResponse::err(
            "SIGURU_GEMINI_API_KEY belum diatur di .env backend maupun di Pengaturan aplikasi.",
        );
    }

    let resp = match state
        .http_client
        .post("https://generativelanguage.googleapis.com/v1/interactions")
        .header("x-goog-api-key", api_key)
        .json(&body_val)
        .send()
        .await
    {
        Ok(r) => r,
        Err(e) => return CloudResponse::err(format!("Gagal menghubungi Gemini API: {e}")),
    };

    let status_code = resp.status().as_u16();
    let text = match resp.text().await {
        Ok(t) => t,
        Err(e) => return CloudResponse::err(format!("Gagal membaca respons Gemini: {e}")),
    };

    if !(200..300).contains(&status_code) {
        return CloudResponse {
            ok: false,
            status: Some(status_code),
            error: Some(text),
            ..Default::default()
        };
    }

    match serde_json::from_str::<Value>(&text) {
        Ok(data) => CloudResponse {
            ok: true,
            status: Some(status_code),
            data: Some(data),
            ..Default::default()
        },
        Err(e) => CloudResponse::err(format!("Respons Gemini bukan JSON valid: {e}")),
    }
}
