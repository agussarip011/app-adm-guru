mod config;
mod db;
mod handlers;
mod models;

use std::net::SocketAddr;
use std::sync::Arc;
use std::time::{Duration, Instant};

use axum::extract::DefaultBodyLimit;
use axum::http::Method;
use axum::routing::{get, post};
use axum::Router;
use tower_http::compression::CompressionLayer;
use tower_http::cors::{Any, CorsLayer};
use tower_http::services::{ServeDir, ServeFile};
use tracing::info;

use crate::config::AppConfig;
use crate::db::Database;
use crate::handlers::{cloud_get_handler, cloud_post_handler, health_handler, AppState};

#[tokio::main]
async fn main() {
    let _ = dotenvy::dotenv();

    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "siguru_rust_backend=info,tower_http=info".into()),
        )
        .init();

    let config = Arc::new(AppConfig::from_env());
    let db = Database::open_and_init(&config.db_path)
        .expect("Gagal membuka atau menginisialisasi database SQLite");

    let http_client = reqwest::Client::builder()
        .timeout(Duration::from_secs(45))
        .build()
        .expect("Gagal membangun HTTP client");

    let state = AppState {
        db,
        config: config.clone(),
        http_client,
        started_at: Instant::now(),
    };

    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods([Method::GET, Method::POST, Method::OPTIONS])
        .allow_headers(Any);

    let max_body_bytes = config.max_body_mb * 1024 * 1024;

    let mut app = Router::new()
        .route("/api/health", get(health_handler))
        .route("/api/cloud", get(cloud_get_handler).post(cloud_post_handler))
        .route("/exec", post(cloud_post_handler).get(cloud_get_handler))
        .with_state(state)
        .layer(DefaultBodyLimit::max(max_body_bytes))
        .layer(CompressionLayer::new())
        .layer(cors);

    let index_file = config.static_dir.join("index.html");
    if config.static_dir.exists() && index_file.exists() {
        info!(
            "Menyajikan frontend statis dari: {}",
            config.static_dir.display()
        );
        let serve_dir =
            ServeDir::new(&config.static_dir).not_found_service(ServeFile::new(index_file));
        app = app.fallback_service(serve_dir);
    } else {
        info!(
            "Folder frontend {} belum ditemukan; server berjalan dalam mode API-only.",
            config.static_dir.display()
        );
        app = app.route(
            "/",
            get(|| async {
                axum::Json(serde_json::json!({
                    "ok": true,
                    "service": "SI-GURU-RUST-API",
                    "message": "Backend Rust + SQLite WAL aktif. Sambungkan URL /api/cloud di Pengaturan Sistem SI-GURU AI atau build siguru-vite/dist/."
                }))
            }),
        );
    }

    let addr: SocketAddr = format!("{}:{}", config.host, config.port)
        .parse()
        .expect("Alamat host/port tidak valid");

    println!();
    println!("========================================================================");
    println!("  SI-GURU AI - BACKEND API RUST (AXUM + SQLITE WAL)");
    println!("========================================================================");
    println!("  Server Lokal      : http://127.0.0.1:{}/", config.port);
    println!("  Endpoint Cloud API: http://127.0.0.1:{}/api/cloud", config.port);
    println!("  Health Check      : http://127.0.0.1:{}/api/health", config.port);
    println!("  Database SQLite   : {}", config.db_path.display());
    println!("========================================================================");
    println!();

    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("Gagal bind port TCP; pastikan port tidak sedang dipakai aplikasi lain");

    axum::serve(listener, app)
        .await
        .expect("Server Axum berhenti karena error fatal");
}
