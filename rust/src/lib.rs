use wasm_bindgen::prelude::*;

const GROUND_Y: f64 = 430.0;
const PLAYER_SIZE: f64 = 38.0;
const LEVEL_LENGTH: f64 = 6200.0;
const GRAVITY: f64 = 2200.0;
const JUMP_FORCE: f64 = -760.0;
const NORMAL_SPEED: f64 = 360.0;
const PRACTICE_SPEED: f64 = 300.0;

// Kept in sync with the first Neon Dash prototype level.
const OBSTACLES: &[(f64, f64, f64)] = &[
    (650.0, 42.0, 48.0), (980.0, 42.0, 48.0),
    (1190.0, 42.0, 48.0), (1235.0, 42.0, 48.0),
    (1580.0, 42.0, 48.0), (1900.0, 42.0, 48.0),
    (1945.0, 42.0, 48.0), (1990.0, 42.0, 48.0),
    (2380.0, 42.0, 48.0), (2730.0, 42.0, 48.0),
    (2775.0, 42.0, 48.0), (3150.0, 42.0, 48.0),
    (3510.0, 42.0, 48.0), (3555.0, 42.0, 48.0),
    (3900.0, 42.0, 48.0), (4250.0, 42.0, 48.0),
    (4295.0, 42.0, 48.0), (4650.0, 42.0, 48.0),
    (5010.0, 42.0, 48.0), (5055.0, 42.0, 48.0),
    (5440.0, 42.0, 48.0), (5800.0, 42.0, 48.0),
];

/// Simulation status returned by update:
/// 0 = running, 1 = collision, 2 = level complete, 3 = practice checkpoint respawn.
#[wasm_bindgen]
pub struct NeonEngine {
    world_position: f64,
    player_y: f64,
    player_velocity: f64,
    on_ground: bool,
    practice_mode: bool,
    checkpoint: f64,
    status: u8,
}

#[wasm_bindgen]
impl NeonEngine {
    #[wasm_bindgen(constructor)]
    pub fn new() -> NeonEngine {
        NeonEngine {
            world_position: 0.0,
            player_y: GROUND_Y - PLAYER_SIZE,
            player_velocity: 0.0,
            on_ground: true,
            practice_mode: false,
            checkpoint: 0.0,
            status: 0,
        }
    }

    /// Advance the fixed game simulation by delta seconds.
    pub fn update(&mut self, delta: f64) -> u8 {
        if self.status != 0 {
            return self.status;
        }

        let dt = delta.clamp(0.0, 0.033);
        let speed = if self.practice_mode { PRACTICE_SPEED } else { NORMAL_SPEED };
        self.world_position += speed * dt;

        if !self.on_ground {
            self.player_velocity += GRAVITY * dt;
            self.player_y += self.player_velocity * dt;
            if self.player_y >= GROUND_Y - PLAYER_SIZE {
                self.player_y = GROUND_Y - PLAYER_SIZE;
                self.player_velocity = 0.0;
                self.on_ground = true;
            }
        }

        let player_world_x = self.world_position + 150.0;
        let player_left = player_world_x + 5.0;
        let player_right = player_world_x + PLAYER_SIZE - 5.0;
        let player_bottom = self.player_y + PLAYER_SIZE - 3.0;

        let collided = OBSTACLES.iter().any(|(x, width, height)| {
            let overlaps_x = player_right > *x + 5.0 && player_left < *x + *width - 5.0;
            let overlaps_y = player_bottom > GROUND_Y - *height + 8.0;
            overlaps_x && overlaps_y
        });

        if collided {
            if self.practice_mode {
                self.world_position = self.checkpoint;
                self.player_y = GROUND_Y - PLAYER_SIZE;
                self.player_velocity = 0.0;
                self.on_ground = true;
                return 3;
            }
            self.status = 1;
            return self.status;
        }

        if self.practice_mode {
            let progress = self.progress();
            if progress > 0 && progress % 20 == 0 {
                self.checkpoint = self.checkpoint.max(self.world_position);
            }
        }

        if self.world_position >= LEVEL_LENGTH {
            self.world_position = LEVEL_LENGTH;
            self.status = 2;
        }
        self.status
    }

    pub fn jump(&mut self) -> bool {
        if self.status != 0 || !self.on_ground {
            return false;
        }
        self.player_velocity = JUMP_FORCE;
        self.on_ground = false;
        true
    }

    pub fn reset(&mut self) {
        self.world_position = 0.0;
        self.player_y = GROUND_Y - PLAYER_SIZE;
        self.player_velocity = 0.0;
        self.on_ground = true;
        self.checkpoint = 0.0;
        self.status = 0;
    }

    pub fn set_practice_mode(&mut self, enabled: bool) {
        self.practice_mode = enabled;
        if enabled {
            self.checkpoint = self.world_position;
        } else {
            self.checkpoint = 0.0;
        }
    }

    pub fn progress(&self) -> u32 {
        ((self.world_position / LEVEL_LENGTH) * 100.0).floor().clamp(0.0, 100.0) as u32
    }

    pub fn world_position(&self) -> f64 { self.world_position }
    pub fn player_y(&self) -> f64 { self.player_y }
    pub fn player_velocity(&self) -> f64 { self.player_velocity }
    pub fn on_ground(&self) -> bool { self.on_ground }
    pub fn status(&self) -> u8 { self.status }
    pub fn engine_version(&self) -> String { "Neon-game engine 0.2.0".to_string() }
}

impl Default for NeonEngine {
    fn default() -> Self { Self::new() }
}

/// Compatibility entry point used by build checks and diagnostics.
#[wasm_bindgen]
pub fn engine_version() -> String {
    "Neon-game engine 0.2.0".to_string()
}
