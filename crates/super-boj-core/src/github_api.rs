use crate::storage::StoreError;
use base64::{engine::general_purpose::STANDARD, Engine as _};
use reqwest::{blocking::Client, Method, StatusCode, Url};
use serde_json::{json, Value};
use std::{io::Read, time::Duration};

type Result<T> = std::result::Result<T, StoreError>;

pub fn auth_error() -> StoreError {
    StoreError::new(
        "GIT_AUTH_FAILED",
        "Reconnect to GitHub to authorize repository writes.",
        false,
    )
}

fn request_error() -> StoreError {
    StoreError::new(
        "GIT_PUSH_FAILED",
        "The GitHub API request could not be completed.",
        true,
    )
}

fn oid(value: &Value) -> Result<&str> {
    value
        .as_str()
        .filter(|sha| sha.len() == 40 && sha.bytes().all(|byte| byte.is_ascii_hexdigit()))
        .ok_or_else(request_error)
}

pub trait GithubWriter {
    fn create_commit(&self, parent: &str, message: &str, files: &[(&str, &str)]) -> Result<String>;
    fn advance_branch(&self, branch: &str, commit: &str) -> Result<bool>;
}

pub struct GithubApi {
    client: Client,
    token: String,
    repo_url: Url,
}

impl GithubApi {
    pub fn new(repo: &str, basic: &str) -> Result<Self> {
        let bytes = STANDARD.decode(basic).map_err(|_| auth_error())?;
        let token = std::str::from_utf8(&bytes)
            .ok()
            .and_then(|value| value.strip_prefix("x-access-token:"))
            .filter(|value| {
                (20..=255).contains(&value.len())
                    && value
                        .bytes()
                        .all(|byte| byte.is_ascii_alphanumeric() || byte == b'_')
            })
            .ok_or_else(auth_error)?;
        let repo_url = Url::parse(&format!("https://api.github.com/repos/{repo}"))
            .map_err(|_| request_error())?;
        let client = Client::builder()
            .redirect(reqwest::redirect::Policy::none())
            .timeout(Duration::from_secs(8))
            .build()
            .map_err(|_| request_error())?;
        Ok(Self {
            client,
            token: token.to_owned(),
            repo_url,
        })
    }

    fn response(
        &self,
        method: Method,
        segments: &[&str],
        body: Option<Value>,
    ) -> Result<reqwest::blocking::Response> {
        let mut url = self.repo_url.clone();
        url.path_segments_mut()
            .map_err(|_| request_error())?
            .extend(segments);
        let mut request = self
            .client
            .request(method, url)
            .bearer_auth(&self.token)
            .header("User-Agent", "SUPER_BOJ")
            .header("Accept", "application/vnd.github+json");
        if let Some(body) = body {
            request = request.json(&body);
        }
        request.send().map_err(|_| request_error())
    }

    fn json(&self, method: Method, segments: &[&str], body: Option<Value>) -> Result<Value> {
        let response = self.response(method, segments, body)?;
        match response.status() {
            StatusCode::UNAUTHORIZED | StatusCode::FORBIDDEN | StatusCode::NOT_FOUND => {
                return Err(auth_error())
            }
            status if !status.is_success() => return Err(request_error()),
            _ => {}
        }
        let mut bytes = Vec::new();
        response
            .take(1024 * 1024)
            .read_to_end(&mut bytes)
            .map_err(|_| request_error())?;
        serde_json::from_slice(&bytes).map_err(|_| request_error())
    }
}

impl GithubWriter for GithubApi {
    fn create_commit(&self, parent: &str, message: &str, files: &[(&str, &str)]) -> Result<String> {
        let base = self.json(Method::GET, &["git", "commits", parent], None)?;
        let entries: Vec<_> = files
            .iter()
            .map(|(path, content)| {
                json!({
                    "path": path, "mode": "100644", "type": "blob", "content": content
                })
            })
            .collect();
        let tree = self.json(
            Method::POST,
            &["git", "trees"],
            Some(json!({
                "base_tree": oid(&base["tree"]["sha"])?, "tree": entries
            })),
        )?;
        let commit = self.json(
            Method::POST,
            &["git", "commits"],
            Some(json!({
                "message": message, "tree": oid(&tree["sha"])?, "parents": [parent]
            })),
        )?;
        Ok(oid(&commit["sha"])?.to_owned())
    }

    fn advance_branch(&self, branch: &str, commit: &str) -> Result<bool> {
        let mut segments = vec!["git", "refs", "heads"];
        segments.extend(branch.split('/'));
        let response = self.response(
            Method::PATCH,
            &segments,
            Some(json!({"sha": commit, "force": false})),
        )?;
        match response.status() {
            status if status.is_success() => Ok(true),
            StatusCode::CONFLICT | StatusCode::UNPROCESSABLE_ENTITY => Ok(false),
            StatusCode::UNAUTHORIZED | StatusCode::FORBIDDEN | StatusCode::NOT_FOUND => {
                Err(auth_error())
            }
            _ => Err(request_error()),
        }
    }
}
