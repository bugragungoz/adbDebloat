//! A second start brings the first window forward (`tauri-plugin-single-instance`). This is for the
//! case the plugin leaves silent: the running copy hangs and cannot come forward.

/// Says so and ends this process when a running copy does not answer.
#[cfg(windows)]
pub fn stop_if_the_other_hangs(identifier: &str) {
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        FindWindowW, MessageBoxW, SendMessageTimeoutW, MB_ICONWARNING, MB_OK, MB_SETFOREGROUND, SMTO_ABORTIFHUNG,
        WM_NULL,
    };
    let wide = |s: &str| s.encode_utf16().chain([0]).collect::<Vec<u16>>();
    // The hidden window the plugin's first instance listens with.
    let class = wide(&format!("{identifier}-sic"));
    let name = wide(&format!("{identifier}-siw"));
    let text = wide(
        "adbDebloat is already running but does not answer.\n\nWait a moment and start it again, or end \
         adbDebloat in Task Manager (Ctrl+Shift+Esc).",
    );
    let title = wide("adbDebloat");
    // SAFETY: every string is zero-terminated and outlives the calls; the window handle is only
    // sent an empty message, and a stale one makes the call fail.
    let answered = unsafe {
        let window = FindWindowW(class.as_ptr(), name.as_ptr());
        window.is_null()
            || SendMessageTimeoutW(window, WM_NULL, 0, 0, SMTO_ABORTIFHUNG, 4000, std::ptr::null_mut()) != 0
    };
    if !answered {
        unsafe {
            MessageBoxW(
                std::ptr::null_mut(),
                text.as_ptr(),
                title.as_ptr(),
                MB_OK | MB_ICONWARNING | MB_SETFOREGROUND,
            );
        }
        std::process::exit(1);
    }
}

#[cfg(not(windows))]
pub fn stop_if_the_other_hangs(_identifier: &str) {}
