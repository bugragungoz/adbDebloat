//! The window: its own title bar, filling the screen, full screen, and the size and place it had
//! last. Moving it by the bar, the edges and the system's snapping are Tauri's and Windows' work.

use crate::commands::Shared;
use crate::settings::{background, Settings};
use crate::state::AppState;
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use tauri::window::Color;
use tauri::{
    AppHandle, Emitter, LogicalSize, Manager, PhysicalPosition, PhysicalSize, WebviewWindow, WebviewWindowBuilder,
    WindowEvent,
};

/// The size the window has when it stops filling the screen, on a screen that is large enough.
const SIZE: (f64, f64) = (1440.0, 880.0);
const MIN: (f64, f64) = (860.0, 500.0);
/// The part of a smaller screen it takes instead.
const SHARE: f64 = 0.85;

/// A rectangle in physical pixels.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct Bounds {
    pub x: i32,
    pub y: i32,
    pub width: u32,
    pub height: u32,
}

/// What the window remembers while it runs.
#[derive(Default)]
pub struct Memory {
    /// The size and place while it neither fills the screen nor is minimized.
    bounds: Mutex<Option<Bounds>>,
    /// Full screen was entered from a window that filled the screen.
    was_maximized: AtomicBool,
}

/// How the window stands, for the title bar.
#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WindowState {
    maximized: bool,
    fullscreen: bool,
    focused: bool,
}

/// Where the window goes: the last place when enough of its bar is on a screen that is still
/// there, else the middle of the main screen in the usual size.
pub fn place(last: Option<Bounds>, screens: &[Bounds], main: Bounds, scale: f64) -> Bounds {
    if let Some(b) = last {
        let seen = screens.iter().any(|s| {
            let left = b.x.max(s.x);
            let right = (b.x + b.width as i32).min(s.x + s.width as i32);
            right - left >= 100 && b.y >= s.y - 8 && b.y + 40 <= s.y + s.height as i32
        });
        if seen {
            return b;
        }
    }
    let side = |wanted: f64, screen: u32| (wanted * scale).min(f64::from(screen) * SHARE).round() as u32;
    let (width, height) = (side(SIZE.0, main.width), side(SIZE.1, main.height));
    Bounds {
        x: main.x + (main.width - width) as i32 / 2,
        y: main.y + (main.height - height) as i32 / 2,
        width,
        height,
    }
}

fn file(state: &AppState) -> PathBuf {
    state.data_dir.join("window.json")
}

fn load(state: &AppState) -> Option<Bounds> {
    serde_json::from_str(&std::fs::read_to_string(file(state)).ok()?).ok()
}

/// Keeps the last size and place for the next start.
pub fn save(state: &AppState) {
    if let Some(bounds) = *state.window.bounds.lock().unwrap() {
        if let Ok(text) = serde_json::to_string(&bounds) {
            let _ = std::fs::create_dir_all(&state.data_dir);
            let _ = std::fs::write(file(state), text);
        }
    }
}

fn state_of(window: &WebviewWindow) -> WindowState {
    WindowState {
        maximized: window.is_maximized().unwrap_or(false),
        fullscreen: window.is_fullscreen().unwrap_or(false),
        focused: window.is_focused().unwrap_or(true),
    }
}

/// The smallest size, so that nothing is cut off at the chosen interface size either.
fn set_min_size(window: &WebviewWindow, zoom: u16) {
    let zoom = f64::from(zoom.max(100)) / 100.0;
    let (mut width, mut height) = (MIN.0 * zoom, MIN.1 * zoom);
    if let Ok(Some(m)) = window.current_monitor() {
        let area = m.work_area().size.to_logical::<f64>(m.scale_factor());
        width = width.min(area.width * SHARE);
        height = height.min(area.height * SHARE);
    }
    let _ = window.set_min_size(Some(LogicalSize::new(width, height)));
}

/// Opens the window the way the settings say. It stays hidden until it has its place, its theme's
/// ground and its bar, so the first picture is the finished one.
pub fn open(app: &AppHandle) -> tauri::Result<()> {
    let state = Arc::clone(app.state::<Arc<AppState>>().inner());
    let settings = state.settings();
    let config = &app.config().app.windows[0];
    let window = WebviewWindowBuilder::from_config(app, config)?
        .decorations(!settings.own_title_bar)
        .build()?;
    let theme = match settings.theme.as_str() {
        "system" if matches!(window.theme(), Ok(tauri::Theme::Light)) => "bugra-light",
        "system" => "bugra",
        id => id,
    };
    if let Some((r, g, b)) = background(theme) {
        let _ = window.set_background_color(Some(Color(r, g, b, 255)));
    }
    let area = |m: &tauri::Monitor| Bounds {
        x: m.work_area().position.x,
        y: m.work_area().position.y,
        width: m.work_area().size.width,
        height: m.work_area().size.height,
    };
    let screens = window.available_monitors()?;
    if let Some(main) = window.primary_monitor()?.or_else(|| screens.first().cloned()) {
        let last = if settings.fill_screen { None } else { load(&state) };
        let areas: Vec<Bounds> = screens.iter().map(area).collect();
        let bounds = place(last, &areas, area(&main), main.scale_factor());
        window.set_position(PhysicalPosition::new(bounds.x, bounds.y))?;
        window.set_size(PhysicalSize::new(bounds.width, bounds.height))?;
        *state.window.bounds.lock().unwrap() = Some(bounds);
    }
    set_min_size(&window, settings.zoom);
    let _ = window.set_zoom(f64::from(settings.zoom) / 100.0);
    if settings.fill_screen {
        window.maximize()?;
    }
    window.show()?;
    window.set_focus()?;

    let watched = window.clone();
    window.on_window_event(move |event| match event {
        WindowEvent::Resized(_) | WindowEvent::Moved(_) => {
            let s = state_of(&watched);
            if !s.maximized && !s.fullscreen && !watched.is_minimized().unwrap_or(false) {
                if let (Ok(at), Ok(size)) = (watched.outer_position(), watched.inner_size()) {
                    *state.window.bounds.lock().unwrap() = Some(Bounds {
                        x: at.x,
                        y: at.y,
                        width: size.width,
                        height: size.height,
                    });
                }
            }
            if matches!(event, WindowEvent::Resized(_)) {
                let _ = watched.emit("window-state", s);
            }
        }
        WindowEvent::Focused(focused) => {
            let _ = watched.emit(
                "window-state",
                WindowState {
                    focused: *focused,
                    ..state_of(&watched)
                },
            );
        }
        // A batch on the phone is the only unfinished work there can be: ask once.
        WindowEvent::CloseRequested { api, .. } => {
            save(&state);
            if state.busy.load(Ordering::SeqCst) {
                api.prevent_close();
                let _ = watched.emit("close-asked", ());
            }
        }
        _ => {}
    });
    Ok(())
}

/// Applies what changed in the settings to the open window.
pub fn apply(app: &AppHandle, before: &Settings, after: &Settings) {
    let Some(window) = app.get_webview_window("main") else {
        return;
    };
    if after.own_title_bar != before.own_title_bar {
        let _ = window.set_decorations(!after.own_title_bar);
    }
    if after.zoom != before.zoom {
        set_min_size(&window, after.zoom);
        let _ = window.set_zoom(f64::from(after.zoom) / 100.0);
    }
}

/// Brings the window to the front, for a second start of the program.
pub fn show(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

/// The one way into and out of full screen. Windows keeps the drawing area of a frameless window
/// that fills the screen above the taskbar, so filling ends before full screen starts, and comes
/// back after it.
fn toggle_fullscreen(window: &WebviewWindow, memory: &Memory) -> tauri::Result<()> {
    if window.is_fullscreen()? {
        window.set_fullscreen(false)?;
        if memory.was_maximized.load(Ordering::SeqCst) {
            window.maximize()?;
        }
    } else {
        let maximized = window.is_maximized()?;
        memory.was_maximized.store(maximized, Ordering::SeqCst);
        if maximized {
            window.unmaximize()?;
        }
        window.set_fullscreen(true)?;
    }
    Ok(())
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum WindowAction {
    Minimize,
    /// Fill the screen or go back; leaves full screen when it is on.
    ToggleMaximize,
    ToggleFullscreen,
    Close,
    /// Close although a batch is running: the owner was asked.
    Quit,
}

#[tauri::command]
pub async fn window_action(window: WebviewWindow, state: Shared<'_>, action: WindowAction) -> Result<(), String> {
    let run = || match action {
        WindowAction::Minimize => window.minimize(),
        WindowAction::ToggleMaximize if window.is_fullscreen()? => toggle_fullscreen(&window, &state.window),
        WindowAction::ToggleMaximize if window.is_maximized()? => window.unmaximize(),
        WindowAction::ToggleMaximize => window.maximize(),
        WindowAction::ToggleFullscreen => toggle_fullscreen(&window, &state.window),
        WindowAction::Close => window.close(),
        WindowAction::Quit => {
            state.stop.store(true, Ordering::SeqCst);
            window.destroy()
        }
    };
    run().map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn window_state(window: WebviewWindow) -> WindowState {
    state_of(&window)
}

#[cfg(test)]
mod tests {
    use super::*;

    const fn b(x: i32, y: i32, width: u32, height: u32) -> Bounds {
        Bounds { x, y, width, height }
    }

    #[test]
    fn the_first_place_is_the_middle_in_a_size_that_fits() {
        let large = b(0, 0, 2560, 1400);
        assert_eq!(place(None, &[large], large, 1.0), b(560, 260, 1440, 880));
        // 1280 x 720 with a taskbar, and a screen at 150 %.
        let small = b(0, 0, 1280, 680);
        assert_eq!(place(None, &[small], small, 1.0), b(96, 51, 1088, 578));
        assert_eq!(place(None, &[large], large, 1.5).width, 2160);
    }

    #[test]
    fn the_last_place_counts_only_on_a_screen_that_is_there() {
        let main = b(0, 0, 1920, 1040);
        let second = b(1920, 0, 1920, 1040);
        let last = b(2100, 100, 1000, 700);
        assert_eq!(place(Some(last), &[main, second], main, 1.0), last);
        assert_eq!(place(Some(last), &[main], main, 1.0), place(None, &[main], main, 1.0));
        // Its bar under the bottom edge cannot be reached either.
        let below = b(100, 1030, 1000, 700);
        assert_ne!(place(Some(below), &[main], main, 1.0), below);
    }
}
