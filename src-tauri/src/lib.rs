/// Opens the window that shows the web build (`dist/`, or the dev server in `tauri dev`).
pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running Diappason");
}
