//! Downloads: the community package list, platform-tools and new versions of adbDebloat.

use std::io::{self, Read};

#[derive(Debug, thiserror::Error)]
pub enum FetchError {
    #[error("the download failed: {0}")]
    Http(String),
    #[error("the server answered {0}")]
    Status(u16),
    #[error("the download is larger than {0} MB")]
    TooLarge(u64),
    #[error("cancelled")]
    Cancelled,
    #[error(transparent)]
    Io(#[from] io::Error),
}

/// Downloads `url` into memory, at most `max` bytes, telling `progress` the bytes so far and the
/// total when the server says it.
pub fn fetch(url: &str, max: u64, progress: &mut dyn FnMut(u64, Option<u64>)) -> Result<Vec<u8>, FetchError> {
    let mut bytes = Vec::new();
    get(url, max, &mut |chunk, done, total| {
        bytes.extend_from_slice(chunk);
        progress(done, total);
        Ok(true)
    })?;
    Ok(bytes)
}

/// Receives each chunk, the bytes so far and the total; false cancels.
pub type Sink<'a> = dyn FnMut(&[u8], u64, Option<u64>) -> io::Result<bool> + 'a;

/// Downloads `url` chunk by chunk.
pub fn get(url: &str, max: u64, sink: &mut Sink<'_>) -> Result<(), FetchError> {
    // The system's own TLS and certificate store (SChannel on Windows), so a proxy or antivirus
    // certificate the computer trusts is trusted here too. The roots must be named: ureq's default
    // swaps the store for a bundled list, and SChannel then rejects a chain that Windows builds to
    // a root of its own (dl.google.com does).
    let agent: ureq::Agent = ureq::Agent::config_builder()
        .tls_config(
            ureq::tls::TlsConfig::builder()
                .provider(ureq::tls::TlsProvider::NativeTls)
                .root_certs(ureq::tls::RootCerts::PlatformVerifier)
                .build(),
        )
        // An https address stays https through its redirects.
        .https_only(url.starts_with("https:"))
        // The name alone: neither the version nor anything about the computer.
        .user_agent("adbDebloat")
        .timeout_connect(Some(std::time::Duration::from_secs(20)))
        .build()
        .into();
    let response = agent.get(url).call().map_err(|e| match e {
        ureq::Error::StatusCode(code) => FetchError::Status(code),
        other => FetchError::Http(other.to_string()),
    })?;
    let total = response
        .headers()
        .get("content-length")
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.parse::<u64>().ok());
    if total.is_some_and(|t| t > max) {
        return Err(FetchError::TooLarge(max / 1_000_000));
    }
    let mut reader = response.into_body().into_with_config().limit(max + 1).reader();
    let mut chunk = [0u8; 64 * 1024];
    let mut done = 0;
    loop {
        let n = reader.read(&mut chunk).map_err(|e| FetchError::Http(e.to_string()))?;
        if n == 0 {
            return Ok(());
        }
        done += n as u64;
        if done > max {
            return Err(FetchError::TooLarge(max / 1_000_000));
        }
        if !sink(&chunk[..n], done, total)? {
            return Err(FetchError::Cancelled);
        }
    }
}
