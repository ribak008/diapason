// Hides the extra console window that Windows opens for release builds. Do not remove.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    diappason_lib::run()
}
