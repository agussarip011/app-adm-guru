use std::env;
use std::path::PathBuf;

#[derive(Clone, Debug)]
pub struct AppConfig {
    pub host: String,
    pub port: u16,
    pub db_path: PathBuf,
    pub api_token: String,
    pub static_dir: PathBuf,
    pub gemini_api_key: String,
    pub max_body_mb: usize,
}

impl AppConfig {
    pub fn from_env() -> Self {
        let host = env::var("SIGURU_HOST")
            .ok()
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .unwrap_or_else(|| "0.0.0.0".to_string());

        let port = env::var("SIGURU_PORT")
            .ok()
            .and_then(|s| s.trim().parse::<u16>().ok())
            .unwrap_or(8787);

        let db_path = env::var("SIGURU_DB_PATH")
            .ok()
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .map(PathBuf::from)
            .unwrap_or_else(|| PathBuf::from("data/siguru.db"));

        let api_token = env::var("SIGURU_API_TOKEN")
            .unwrap_or_default()
            .trim()
            .to_string();

        let static_dir = env::var("SIGURU_STATIC_DIR")
            .ok()
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .map(PathBuf::from)
            .unwrap_or_else(|| PathBuf::from("../siguru-vite/dist"));

        let gemini_api_key = env::var("SIGURU_GEMINI_API_KEY")
            .unwrap_or_default()
            .trim()
            .to_string();

        let max_body_mb = env::var("SIGURU_MAX_BODY_MB")
            .ok()
            .and_then(|s| s.trim().parse::<usize>().ok())
            .map(|v| v.clamp(1, 200))
            .unwrap_or(25);

        Self {
            host,
            port,
            db_path,
            api_token,
            static_dir,
            gemini_api_key,
            max_body_mb,
        }
    }

    pub fn verify_token(&self, incoming: Option<&str>) -> bool {
        if self.api_token.is_empty() {
            return true;
        }
        incoming.map(|t| t.trim() == self.api_token).unwrap_or(false)
    }
}
