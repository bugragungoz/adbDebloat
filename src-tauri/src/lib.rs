//! The adbDebloat window and the commands it calls. Everything about adb and Android lives in
//! `adb-core`; this crate wires it to Tauri.

mod commands;
mod instance;
mod settings;
mod state;
mod update;
mod window;

use std::sync::Arc;
use tauri::Manager;

pub fn run() {
    if update::before_the_window() {
        return;
    }
    let context = tauri::generate_context!();
    instance::stop_if_the_other_hangs(&context.config().identifier);
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            // Two windows would send commands to the same phone at once; show the first instead.
            window::show(app);
        }))
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let config_dir = app.path().app_config_dir().ok();
            let data_dir = app.path().app_local_data_dir()?;
            let shared = Arc::new(state::AppState::new(config_dir, data_dir));
            if shared.community_is_due() {
                let background = Arc::clone(&shared);
                std::thread::spawn(move || {
                    // Offline is fine: the built-in list (or the last download) stays in use.
                    let _ = background.refresh_community();
                });
            }
            update::clean_up(&shared);
            app.manage(shared);
            window::open(app.handle())?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_status,
            commands::get_device,
            commands::get_packages,
            commands::apply,
            commands::stop_batch,
            commands::get_history,
            commands::pair,
            commands::connect,
            commands::disconnect,
            commands::switch_to_wifi,
            commands::reboot,
            commands::download_platform_tools,
            commands::refresh_knowledge,
            commands::get_settings,
            commands::set_settings,
            window::window_action,
            window::window_state,
            update::check_update,
            update::download_update,
            update::cancel_update,
            update::install_update,
            update::launched,
        ])
        .run(context)
        .expect("adbDebloat could not start");
}
