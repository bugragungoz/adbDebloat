//! Updating from inside the program: ask, download, check, put in place, start again. What GitHub
//! says and the file's check are in `adb_core::update`.
//!
//! The running program cannot replace itself while it runs. An installed copy leaves a helper (this
//! program, copied to the data folder, with `--install-update`) that waits for it to end, runs the
//! installer and starts the new version. A portable copy is renamed, and the new one takes its place.
//! Either way the next program waits for this one to end first: the other end of its input closes
//! with the process, however it ends. Otherwise it would find the single-instance lock still held.

use crate::commands::{blocking, CmdError, Shared};
use crate::state::AppState;
use crate::window;
use adb_core::update::{self, CopyKind, News, Release, UpdateError, Version, RELEASES_PAGE};
use serde::Serialize;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use tauri::{AppHandle, Emitter};

const INSTALL: &str = "--install-update";
const AFTER: &str = "--after-update";
const FAILED: &str = "--update-failed";

#[derive(Default)]
pub struct Updates {
    found: Mutex<Option<Release>>,
    ready: Mutex<Option<PathBuf>>,
    downloading: AtomicBool,
    cancel: AtomicBool,
}

fn this_version() -> Version {
    Version::parse(env!("CARGO_PKG_VERSION")).expect("the version is X.Y.Z")
}

fn dir(state: &AppState) -> PathBuf {
    state.data_dir.join("update")
}

impl From<UpdateError> for CmdError {
    fn from(e: UpdateError) -> Self {
        let code = match &e {
            UpdateError::Offline(_) => "update_offline",
            UpdateError::Answer(_) => "update_answer",
            UpdateError::NoFile(_) => "update_no_file",
            UpdateError::Broken(_) => "update_broken",
            UpdateError::Cancelled => "update_cancelled",
            UpdateError::Io(_) => "update_io",
        };
        CmdError::new(code, e.to_string())
    }
}

/// A newer version, as the About section shows it.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateInfo {
    version: String,
    date: String,
    page: String,
    news: Vec<News>,
    /// The size of its file; `None` when this copy cannot be updated from inside.
    size: Option<u64>,
    copy: CopyKind,
}

/// Asks github.com for a newer version; `None` when this is the newest.
#[tauri::command]
pub async fn check_update(state: Shared<'_>) -> Result<Option<UpdateInfo>, CmdError> {
    blocking(&state, |s| {
        let copy = CopyKind::of(&std::env::current_exe().map_err(UpdateError::from)?);
        let release = update::latest(this_version(), copy)?;
        let info = release.as_ref().map(|r| UpdateInfo {
            version: r.version.to_string(),
            date: r.date.clone(),
            page: r.page.clone(),
            // Without the news the update is still worth showing.
            news: update::news(this_version(), r.version).unwrap_or_default(),
            // Releases carry Windows programs only.
            size: r.asset.as_ref().filter(|_| cfg!(windows)).map(|a| a.size),
            copy,
        });
        *s.update.found.lock().unwrap() = release;
        *s.update.ready.lock().unwrap() = None;
        Ok(info)
    })
    .await
}

#[derive(Clone, Serialize)]
struct Progress {
    done: u64,
    total: u64,
}

/// Downloads the file of the version found and checks it.
#[tauri::command]
pub async fn download_update(app: AppHandle, state: Shared<'_>) -> Result<(), CmdError> {
    blocking(&state, move |s| {
        let release = s.update.found.lock().unwrap().clone();
        let asset = release
            .and_then(|r| r.asset)
            .ok_or_else(|| UpdateError::NoFile(RELEASES_PAGE.into()))?;
        if s.update.downloading.swap(true, Ordering::SeqCst) {
            return Err(CmdError::new("busy", ""));
        }
        s.update.cancel.store(false, Ordering::SeqCst);
        let result = update::download(&asset, &dir(&s), &mut |done, total| {
            let _ = app.emit("update-progress", Progress { done, total });
            !s.update.cancel.load(Ordering::SeqCst)
        });
        s.update.downloading.store(false, Ordering::SeqCst);
        *s.update.ready.lock().unwrap() = Some(result?);
        Ok(())
    })
    .await
}

#[tauri::command]
pub fn cancel_update(state: Shared<'_>) {
    state.update.cancel.store(true, Ordering::SeqCst);
}

/// Closes this version and lets the downloaded one take its place.
#[tauri::command]
pub async fn install_update(app: AppHandle, state: Shared<'_>) -> Result<(), CmdError> {
    blocking(&state, move |s| {
        // The phone is being changed, or platform-tools are being unpacked.
        if s.busy.load(Ordering::SeqCst) || s.downloading.load(Ordering::SeqCst) {
            return Err(CmdError::new("busy", ""));
        }
        let ready = s.update.ready.lock().unwrap().clone();
        let release = s.update.found.lock().unwrap().clone();
        let (Some(file), Some(release)) = (ready, release) else {
            return Err(UpdateError::NoFile(RELEASES_PAGE.into()).into());
        };
        let exe = std::env::current_exe().map_err(UpdateError::from)?;
        let mut next = match CopyKind::of(&exe) {
            CopyKind::Installed => {
                let helper = file.with_file_name("adbDebloat-update.exe");
                std::fs::copy(&exe, &helper).map_err(UpdateError::from)?;
                let mut c = Command::new(helper);
                c.arg(INSTALL).arg(&file).arg(&exe);
                c
            }
            CopyKind::Portable => {
                let start = update::replace_portable(&exe, &file, this_version(), release.version)
                    .map_err(UpdateError::from)?;
                let mut c = Command::new(start);
                c.arg(AFTER);
                c
            }
        };
        start_after_this(&mut next).map_err(UpdateError::from)?;
        window::save(&s);
        app.exit(0);
        Ok(())
    })
    .await
}

/// Starts a program that waits for this one to end.
fn start_after_this(next: &mut Command) -> std::io::Result<()> {
    let child = next
        .stdin(Stdio::piped())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()?;
    // Never closed by hand: the system closes it when this process ends.
    std::mem::forget(child.stdin);
    Ok(())
}

/// Waits until the program that started this one has ended.
fn wait_for_the_old_one() {
    let _ = std::io::stdin().read_to_end(&mut Vec::new());
}

/// How this start came about, for a sentence in the window.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Launch {
    Usual,
    Updated,
    UpdateFailed,
}

pub fn launch() -> Launch {
    match std::env::args().nth(1).as_deref() {
        Some(AFTER) => Launch::Updated,
        Some(FAILED) => Launch::UpdateFailed,
        _ => Launch::Usual,
    }
}

#[tauri::command]
pub fn launched() -> Launch {
    launch()
}

/// Handles the start of an update's second half, before there is a window. True when this process
/// was only the helper and has nothing more to do.
pub fn before_the_window() -> bool {
    let args: Vec<_> = std::env::args_os().skip(1).collect();
    let Some(first) = args.first().and_then(|a| a.to_str()) else {
        return false;
    };
    match (first, args.get(1), args.get(2)) {
        (AFTER, ..) => wait_for_the_old_one(),
        (INSTALL, Some(installer), Some(exe)) => {
            wait_for_the_old_one();
            let flag = if run_installer(Path::new(installer)) {
                AFTER
            } else {
                FAILED
            };
            let _ = Command::new(exe).arg(flag).stdin(Stdio::null()).spawn();
            return true;
        }
        _ => {}
    }
    false
}

/// Windows Installer asks for permission itself, and puts the old version back when it fails or is
/// cancelled. 3010 means done, with a restart of Windows still to come.
fn run_installer(msi: &Path) -> bool {
    Command::new("msiexec")
        .arg("/i")
        .arg(msi)
        .args(["/passive", "/norestart"])
        .status()
        .is_ok_and(|s| matches!(s.code(), Some(0 | 3010)))
}

/// Removes what an earlier update left in the data folder.
pub fn clean_up(state: &AppState) {
    let _ = std::fs::remove_dir_all(dir(state));
}
