use wasm_bindgen::prelude::*;

/// Initial WebAssembly entry point for Neon-game.
#[wasm_bindgen]
pub fn engine_version() -> String {
    "Neon-game engine 0.1.0".to_string()
}
