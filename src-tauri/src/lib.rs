use std::{
    io::Write,
    process::{Command, Stdio},
};
use tauri::Manager;

#[tauri::command]
async fn engine_request(
    app: tauri::AppHandle,
    path: String,
    key: String,
    text: String,
) -> Result<serde_json::Value, String> {
    if !matches!(path.as_str(), "/quota" | "/songs" | "/songs/generate")
        || key.len() > 512
        || text.len() > 8000
    {
        return Err("Invalid request".into());
    }
    let data = app
        .path()
        .app_local_data_dir()
        .map_err(|_| "Data directory unavailable")?
        .join("songs");
    tauri::async_runtime::spawn_blocking(move || {
        let folder = std::env::current_exe().map_err(|_| "Missing application path")?;
        let path_to_engine =
            folder.with_file_name(format!("songforge-engine{}", std::env::consts::EXE_SUFFIX));
        let mut command = Command::new(path_to_engine);
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            command.creation_flags(0x08000000);
        }
        let mut child = command
            .arg(data)
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::null())
            .spawn()
            .map_err(|_| "Engine unavailable")?;
        let input = serde_json::json!({"path":path,"key":key,"text":text});
        let sent = child
            .stdin
            .take()
            .ok_or("Missing stdin")?
            .write_all(input.to_string().as_bytes());
        let out = child.wait_with_output().map_err(|_| "Engine error")?;
        if sent.is_err() || !out.status.success() {
            return Err("Engine failed".to_owned());
        }
        serde_json::from_slice(&out.stdout).map_err(|_| "Invalid engine response".to_owned())
    })
    .await
    .map_err(|_| "Engine task failed")?
}

pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            if let Some(window) = app.get_webview_window("main") {
                if let Ok(Some(monitor)) = window.current_monitor() {
                    let size = monitor
                        .work_area()
                        .size
                        .to_logical::<f64>(monitor.scale_factor());
                    if size.width < 1340.0 || size.height < 892.0 {
                        window.maximize()?;
                    }
                }
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![engine_request])
        .run(tauri::generate_context!())
        .expect("Unable to start SongForge");
}
