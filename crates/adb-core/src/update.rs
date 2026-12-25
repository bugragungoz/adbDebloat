//! A newer version of adbDebloat: asking GitHub, reading what is new, downloading the file and
//! checking it. Putting it in place is the shell's work, except the portable copy's file moves.

use crate::fetch::{fetch, get, FetchError};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::fs;
use std::io;
use std::path::{Path, PathBuf};

const LATEST_URL: &str = "https://api.github.com/repos/bugragungoz/adbDebloat/releases/latest";
/// Files are accepted from here only.
const DOWNLOADS: &str = "https://github.com/bugragungoz/adbDebloat/releases/download/";
pub const RELEASES_PAGE: &str = "https://github.com/bugragungoz/adbDebloat/releases";
const RAW: &str = "https://raw.githubusercontent.com/bugragungoz/adbDebloat/";
const MAX_FILE: u64 = 300_000_000;

/// How this copy came to the computer, and so how a new one takes its place.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum CopyKind {
    Installed,
    Portable,
}

impl CopyKind {
    /// The installer puts LICENSE.txt beside the program; a copy without it is portable.
    pub fn of(exe: &Path) -> Self {
        if exe.with_file_name("LICENSE.txt").is_file() {
            CopyKind::Installed
        } else {
            CopyKind::Portable
        }
    }

    /// The name of its file in a release.
    pub fn file_name(self, version: Version) -> String {
        match self {
            CopyKind::Installed => format!("adbDebloat-{version}-x64.msi"),
            CopyKind::Portable => format!("adbDebloat-{version}.exe"),
        }
    }
}

/// A version compared as numbers: 0.4.10 is newer than 0.4.9.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub struct Version(u32, u32, u32);

impl Version {
    pub fn parse(text: &str) -> Option<Self> {
        let text = text.trim();
        let mut parts = text.strip_prefix('v').unwrap_or(text).split('.');
        let mut next = || parts.next()?.parse().ok();
        let version = Version(next()?, next()?, next()?);
        parts.next().is_none().then_some(version)
    }
}

impl std::fmt::Display for Version {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}.{}.{}", self.0, self.1, self.2)
    }
}

#[derive(Debug, thiserror::Error)]
pub enum UpdateError {
    /// github.com did not answer.
    #[error("{0}")]
    Offline(String),
    #[error("{0}")]
    Answer(String),
    /// The release has no file for this copy, or one without a digest.
    #[error("no {0} in the release")]
    NoFile(String),
    /// The file is not the one GitHub describes.
    #[error("the SHA-256 is {0}")]
    Broken(String),
    #[error("cancelled")]
    Cancelled,
    #[error(transparent)]
    Io(#[from] io::Error),
}

impl From<FetchError> for UpdateError {
    fn from(e: FetchError) -> Self {
        match e {
            FetchError::Http(d) => UpdateError::Offline(d),
            FetchError::Cancelled => UpdateError::Cancelled,
            other => UpdateError::Answer(other.to_string()),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Asset {
    pub name: String,
    pub url: String,
    pub size: u64,
    pub sha256: String,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Release {
    pub version: Version,
    /// The day it was published, "2027-01-10".
    pub date: String,
    pub page: String,
    /// `None` when the release has no file this copy may use.
    pub asset: Option<Asset>,
}

#[derive(Deserialize)]
struct ReleaseJson {
    tag_name: String,
    #[serde(default)]
    published_at: Option<String>,
    #[serde(default)]
    assets: Vec<AssetJson>,
}

#[derive(Deserialize)]
struct AssetJson {
    name: String,
    size: u64,
    browser_download_url: String,
    #[serde(default)]
    digest: Option<String>,
}

/// Reads GitHub's answer; `None` when it is not newer than `current`.
pub fn parse_release(json: &str, current: Version, copy: CopyKind) -> Result<Option<Release>, UpdateError> {
    let json: ReleaseJson = serde_json::from_str(json).map_err(|e| UpdateError::Answer(e.to_string()))?;
    let version = Version::parse(&json.tag_name).ok_or_else(|| UpdateError::Answer(json.tag_name.clone()))?;
    if version <= current {
        return Ok(None);
    }
    let wanted = copy.file_name(version);
    let asset = json.assets.into_iter().find(|a| a.name == wanted).and_then(|a| {
        let sha256 = a.digest?.strip_prefix("sha256:")?.to_lowercase();
        (sha256.len() == 64 && a.browser_download_url.starts_with(DOWNLOADS)).then_some(Asset {
            name: a.name,
            url: a.browser_download_url,
            size: a.size,
            sha256,
        })
    });
    Ok(Some(Release {
        version,
        date: json.published_at.unwrap_or_default().chars().take(10).collect(),
        page: format!("{RELEASES_PAGE}/tag/v{version}"),
        asset,
    }))
}

/// Asks GitHub for the latest release.
pub fn latest(current: Version, copy: CopyKind) -> Result<Option<Release>, UpdateError> {
    parse_release(&text(LATEST_URL)?, current, copy)
}

fn text(url: &str) -> Result<String, UpdateError> {
    let bytes = fetch(url, 5_000_000, &mut |_, _| {})?;
    String::from_utf8(bytes).map_err(|e| UpdateError::Answer(e.to_string()))
}

/// One version's part of the changelog.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct News {
    pub version: String,
    pub groups: Vec<NewsGroup>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct NewsGroup {
    /// "Added", "Fixed"; empty for lines before the first heading.
    pub title: String,
    pub items: Vec<String>,
}

/// The changelog of that release, from the version after `current` on.
pub fn news(current: Version, latest: Version) -> Result<Vec<News>, UpdateError> {
    Ok(parse_news(
        &text(&format!("{RAW}v{latest}/CHANGELOG.md"))?,
        current,
        latest,
    ))
}

/// Reads `## [X.Y.Z] - date` sections with `### Added` groups and `- ` lines.
pub fn parse_news(changelog: &str, current: Version, latest: Version) -> Vec<News> {
    let mut list: Vec<News> = Vec::new();
    let mut reading = false;
    let mut in_item = false;
    for line in changelog.lines() {
        if let Some(heading) = line.strip_prefix("## ") {
            let number = heading.trim_start_matches('[').split([']', ' ']).next().unwrap_or("");
            let version = Version::parse(number);
            reading = version.is_some_and(|v| v > current && v <= latest);
            in_item = false;
            if reading {
                list.push(News {
                    version: number.to_string(),
                    groups: Vec::new(),
                });
            }
            continue;
        }
        if !reading {
            continue;
        }
        let groups = &mut list.last_mut().expect("a section is open").groups;
        let line = line.trim();
        if let Some(title) = line.strip_prefix("### ") {
            in_item = false;
            groups.push(NewsGroup {
                title: title.to_string(),
                items: Vec::new(),
            });
        } else if let Some(item) = line.strip_prefix("- ") {
            in_item = true;
            if groups.is_empty() {
                groups.push(NewsGroup {
                    title: String::new(),
                    items: Vec::new(),
                });
            }
            groups.last_mut().expect("a group is open").items.push(plain(item));
        } else if line.is_empty() {
            in_item = false;
        } else if in_item {
            if let Some(item) = groups.last_mut().and_then(|g| g.items.last_mut()) {
                item.push(' ');
                item.push_str(&plain(line));
            }
        }
    }
    list
}

/// Markdown marks out of a changelog line: the window shows plain text.
fn plain(text: &str) -> String {
    text.replace("**", "").replace('`', "")
}

/// Downloads the file into `dir` as `.part`, checks its SHA-256 and gives it its name.
/// `progress` returns false to cancel.
pub fn download(asset: &Asset, dir: &Path, progress: &mut dyn FnMut(u64, u64) -> bool) -> Result<PathBuf, UpdateError> {
    save(asset, dir, &asset.url, progress)
}

fn save(
    asset: &Asset,
    dir: &Path,
    url: &str,
    progress: &mut dyn FnMut(u64, u64) -> bool,
) -> Result<PathBuf, UpdateError> {
    fs::create_dir_all(dir)?;
    let part = dir.join(format!("{}.part", asset.name));
    let result = (|| {
        let mut file = fs::File::create(&part)?;
        let mut hash = Sha256::new();
        get(url, MAX_FILE, &mut |chunk, done, _| {
            hash.update(chunk);
            io::Write::write_all(&mut file, chunk)?;
            Ok(progress(done, asset.size))
        })?;
        file.sync_all()?;
        drop(file);
        let sha256: String = hash.finalize().iter().map(|b| format!("{b:02x}")).collect();
        if sha256 != asset.sha256 {
            return Err(UpdateError::Broken(sha256));
        }
        let ready = dir.join(&asset.name);
        fs::rename(&part, &ready)?;
        Ok(ready)
    })();
    if result.is_err() {
        let _ = fs::remove_file(&part);
    }
    result
}

/// Puts a downloaded portable program in place of the running one and returns the program to
/// start. The old one stays beside it as `adbDebloat-<old>.exe`: Windows lets a running program be
/// renamed, not overwritten.
pub fn replace_portable(running: &Path, new: &Path, old: Version, version: Version) -> io::Result<PathBuf> {
    let kept = running.with_file_name(CopyKind::Portable.file_name(old));
    if running == kept {
        // It already carries its version: the new one stands beside it under its own.
        let target = running.with_file_name(CopyKind::Portable.file_name(version));
        fs::copy(new, &target)?;
        return Ok(target);
    }
    fs::rename(running, &kept)?;
    if let Err(e) = fs::copy(new, running) {
        let _ = fs::remove_file(running);
        fs::rename(&kept, running)?;
        return Err(e);
    }
    Ok(running.to_path_buf())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{Read, Write};

    fn v(text: &str) -> Version {
        Version::parse(text).unwrap()
    }

    fn temp_dir(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("adbdebloat-update-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    fn sha(bytes: &[u8]) -> String {
        Sha256::digest(bytes).iter().map(|b| format!("{b:02x}")).collect()
    }

    /// Answers one request with `body`, saying it is `length` bytes long.
    fn serve(body: Vec<u8>, length: usize) -> String {
        let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let url = format!("http://{}/file", listener.local_addr().unwrap());
        std::thread::spawn(move || {
            let (mut stream, _) = listener.accept().unwrap();
            let mut request = [0u8; 4096];
            let n = stream.read(&mut request).unwrap();
            let request = String::from_utf8_lossy(&request[..n]).to_lowercase();
            assert!(request.contains("user-agent: adbdebloat\r\n"), "{request}");
            let _ = write!(stream, "HTTP/1.1 200 OK\r\nContent-Length: {length}\r\n\r\n");
            let _ = stream.write_all(&body);
        });
        url
    }

    #[test]
    fn versions_compare_as_numbers() {
        assert!(v("0.4.10") > v("0.4.9"));
        assert!(v("v2.1.0") > v("2.0.9"));
        assert_eq!(v("v2.1.0").to_string(), "2.1.0");
        for bad in ["", "2.1", "2.1.0.1", "2.1.0-beta", "latest"] {
            assert_eq!(Version::parse(bad), None, "{bad}");
        }
    }

    fn release_json(digest: &str, url: &str) -> String {
        format!(
            r#"{{"tag_name":"v2.2.0","published_at":"2027-01-10T08:00:00Z","assets":[
                {{"name":"adbDebloat-2.2.0-x64.msi","size":5,"browser_download_url":"{url}","digest":{digest}}},
                {{"name":"SHA256SUMS.txt","size":1,"browser_download_url":"{url}","digest":null}}]}}"#
        )
    }

    #[test]
    fn a_release_counts_only_when_it_is_newer_and_its_file_can_be_checked() {
        let digest = format!("\"sha256:{}\"", "ab".repeat(32));
        let url = format!("{DOWNLOADS}v2.2.0/adbDebloat-2.2.0-x64.msi");
        let json = release_json(&digest, &url);
        let release = parse_release(&json, v("2.1.0"), CopyKind::Installed).unwrap().unwrap();
        assert_eq!(release.date, "2027-01-10");
        assert_eq!(release.asset.unwrap().sha256, "ab".repeat(32));

        assert_eq!(parse_release(&json, v("2.2.0"), CopyKind::Installed).unwrap(), None);
        assert_eq!(parse_release(&json, v("3.0.0"), CopyKind::Installed).unwrap(), None);
        // No portable file in it, no digest, or an address outside the project's releases.
        let asset = |json: &str, copy| parse_release(json, v("2.1.0"), copy).unwrap().unwrap().asset;
        assert_eq!(asset(&json, CopyKind::Portable), None);
        assert_eq!(asset(&release_json("null", &url), CopyKind::Installed), None);
        assert_eq!(
            asset(&release_json(&digest, "https://example.com/a.msi"), CopyKind::Installed),
            None
        );
        assert!(parse_release("{}", v("2.1.0"), CopyKind::Installed).is_err());
    }

    #[test]
    fn the_news_are_every_version_after_this_one() {
        let text =
            "# Changelog\n\n## [2.2.0] - 2027-01-10\n\n### Added\n\n- **One** thing\n  on two lines.\n- `Two`.\n\n\
                    ## [2.1.0] - 2026-12-25\n\n- Loose line.\n\n## [2.0.0] - 2026-10-01\n\n- Old.\n";
        let news = parse_news(text, v("2.0.0"), v("2.2.0"));
        assert_eq!(news.len(), 2);
        assert_eq!(news[0].version, "2.2.0");
        assert_eq!(news[0].groups[0].title, "Added");
        assert_eq!(news[0].groups[0].items, ["One thing on two lines.", "Two."]);
        assert_eq!(news[1].groups[0].items, ["Loose line."]);
        assert_eq!(
            parse_news(text, v("2.0.0"), v("2.1.0")).len(),
            1,
            "not beyond the release"
        );
    }

    #[test]
    fn this_repositorys_changelog_can_be_read() {
        let text = include_str!("../../../CHANGELOG.md");
        let current = v(env!("CARGO_PKG_VERSION"));
        let news = parse_news(text, v("0.0.0"), current);
        assert_eq!(
            news[0].version,
            current.to_string(),
            "the changelog has this version on top"
        );
        assert!(news.iter().all(|n| n.groups.iter().any(|g| !g.items.is_empty())));
    }

    #[test]
    fn a_download_is_kept_only_when_its_digest_matches() {
        let dir = temp_dir("download");
        let body = vec![7u8; 300_000];
        let mut asset = Asset {
            name: "adbDebloat-2.2.0.exe".into(),
            url: String::new(),
            size: body.len() as u64,
            sha256: sha(&body),
        };
        let mut last = 0;
        let file = save(&asset, &dir, &serve(body.clone(), body.len()), &mut |done, total| {
            assert_eq!(total, 300_000);
            last = done;
            true
        })
        .unwrap();
        assert_eq!(last, 300_000);
        assert_eq!(fs::read(&file).unwrap(), body);
        fs::remove_file(&file).unwrap();

        // Cancelled, cut off half way, and another file than GitHub describes: nothing stays.
        let cancelled = save(&asset, &dir, &serve(body.clone(), body.len()), &mut |_, _| false);
        assert!(matches!(cancelled, Err(UpdateError::Cancelled)), "{cancelled:?}");
        let cut = save(&asset, &dir, &serve(body[..1000].to_vec(), body.len()), &mut |_, _| {
            true
        });
        assert!(matches!(cut, Err(UpdateError::Offline(_))), "{cut:?}");
        asset.sha256 = sha(b"something else");
        let broken = save(&asset, &dir, &serve(body.clone(), body.len()), &mut |_, _| true);
        assert!(matches!(broken, Err(UpdateError::Broken(_))), "{broken:?}");
        assert_eq!(fs::read_dir(&dir).unwrap().count(), 0);
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn a_portable_copy_is_replaced_and_the_old_one_stays() {
        let dir = temp_dir("portable");
        let new = dir.join("downloaded");
        fs::write(&new, "new").unwrap();
        let running = dir.join("adbDebloat.exe");
        fs::write(&running, "old").unwrap();
        let start = replace_portable(&running, &new, v("2.1.0"), v("2.2.0")).unwrap();
        assert_eq!(start, running);
        assert_eq!(fs::read(&running).unwrap(), b"new");
        assert_eq!(fs::read(dir.join("adbDebloat-2.1.0.exe")).unwrap(), b"old");

        // A copy that carries its version is left as it is.
        let named = dir.join("adbDebloat-2.1.0.exe");
        let start = replace_portable(&named, &new, v("2.1.0"), v("2.2.0")).unwrap();
        assert_eq!(start, dir.join("adbDebloat-2.2.0.exe"));
        assert_eq!(fs::read(&named).unwrap(), b"old");

        // When the new file cannot be read, the old one is back in its place.
        assert!(replace_portable(&running, &dir.join("missing"), v("2.2.0"), v("2.3.0")).is_err());
        assert_eq!(fs::read(&running).unwrap(), b"new");
        assert_eq!(CopyKind::of(&running), CopyKind::Portable);
        fs::write(dir.join("LICENSE.txt"), "MIT").unwrap();
        assert_eq!(CopyKind::of(&running), CopyKind::Installed);
        let _ = fs::remove_dir_all(&dir);
    }
}
