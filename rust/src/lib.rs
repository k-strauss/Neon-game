use wasm_bindgen::prelude::*;

const GROUND_Y: f64 = 430.0;
const PLAYER_SIZE: f64 = 38.0;
const LEVEL_LENGTH: f64 = 6200.0;
const GRAVITY: f64 = 2200.0;
const JUMP_FORCE: f64 = -760.0;
const NORMAL_SPEED: f64 = 360.0;
const PRACTICE_SPEED: f64 = 300.0;
const SHIP_GRAVITY: f64 = 1450.0;
const SHIP_THRUST: f64 = 3100.0;
const SHIP_MAX_SPEED: f64 = 620.0;

const SPIKES: &[(f64, f64, f64)] = &[
    (650.0,42.0,48.0),(980.0,42.0,48.0),(1190.0,42.0,48.0),(1235.0,42.0,48.0),
    (1580.0,42.0,48.0),(1900.0,42.0,48.0),(1945.0,42.0,48.0),(1990.0,42.0,48.0),
    (2380.0,42.0,48.0),(2730.0,42.0,48.0),(2775.0,42.0,48.0),(3150.0,42.0,48.0),
    (3510.0,42.0,48.0),(3555.0,42.0,48.0),(3900.0,42.0,48.0),(4250.0,42.0,48.0),
    (4295.0,42.0,48.0),(4650.0,42.0,48.0),(5010.0,42.0,48.0),(5055.0,42.0,48.0),
    (5440.0,42.0,48.0),(5800.0,42.0,48.0)
];
const BLOCKS: &[(f64, f64, f64)] = &[(850.0,44.0,58.0),(3300.0,48.0,66.0),(4880.0,48.0,58.0)];
const ORBS: &[(f64, f64)] = &[(1450.0,300.0),(3000.0,285.0),(4600.0,300.0)];
const PADS: &[f64] = &[2200.0,4000.0,5300.0];
const CHECKPOINTS: &[f64] = &[1400.0,2400.0,3600.0,4800.0];

#[wasm_bindgen]
pub struct NeonEngine {
    world_position: f64, player_y: f64, player_velocity: f64, on_ground: bool,
    practice_mode: bool, checkpoint: f64, status: u8, last_event: u8,
    orb_used: [bool;3], pad_used: [bool;3], ship_thrust: bool, ship_mode: bool,
}

#[wasm_bindgen]
impl NeonEngine {
    #[wasm_bindgen(constructor)]
    pub fn new() -> NeonEngine {
        NeonEngine {
            world_position:0.0, player_y:GROUND_Y-PLAYER_SIZE, player_velocity:0.0,
            on_ground:true, practice_mode:false, checkpoint:0.0, status:0, last_event:0,
            orb_used:[false;3], pad_used:[false;3], ship_thrust:false, ship_mode:false,
        }
    }

    pub fn update(&mut self, delta: f64) -> u8 {
        self.last_event = 0;
        if self.status != 0 { return self.status; }
        let dt = delta.clamp(0.0, 0.033);
        self.world_position += (if self.practice_mode { PRACTICE_SPEED } else { NORMAL_SPEED }) * dt;
        self.ship_mode = (2500.0..3150.0).contains(&self.world_position)
            || (4300.0..4650.0).contains(&self.world_position);

        if self.ship_mode {
            self.on_ground = false;
            self.player_velocity += SHIP_GRAVITY * dt;
            if self.ship_thrust { self.player_velocity -= SHIP_THRUST * dt; }
            self.player_velocity = self.player_velocity.clamp(-SHIP_MAX_SPEED, SHIP_MAX_SPEED);
            self.player_y += self.player_velocity * dt;
            if self.player_y < 18.0 { self.player_y=18.0; self.player_velocity=0.0; }
            if self.player_y > GROUND_Y-PLAYER_SIZE {
                self.player_y=GROUND_Y-PLAYER_SIZE; self.player_velocity=0.0;
            }
        } else if !self.on_ground {
            self.player_velocity += GRAVITY * dt;
            self.player_y += self.player_velocity * dt;
            if self.player_y >= GROUND_Y-PLAYER_SIZE {
                self.player_y=GROUND_Y-PLAYER_SIZE; self.player_velocity=0.0; self.on_ground=true;
            }
        }

        // Checkpoints are crossed once, in order, and never drift with frame timing.
        if self.practice_mode {
            for &point in CHECKPOINTS {
                if self.world_position >= point && self.checkpoint < point {
                    self.checkpoint = point;
                    self.last_event = 3;
                }
            }
        }

        let left=self.world_position+5.0;
        let right=self.world_position+PLAYER_SIZE-5.0;
        let bottom=self.player_y+PLAYER_SIZE-3.0;
        let hit = SPIKES.iter().any(|(x,w,h)|
            right > *x+5.0 && left < *x+*w-5.0 && bottom > GROUND_Y-*h+8.0)
            || BLOCKS.iter().any(|(x,w,h)|
            right > *x && left < *x+*w && bottom > GROUND_Y-*h+4.0);
        if hit {
            if self.practice_mode { self.respawn(); return 3; }
            self.status=1; return 1;
        }

        for (i,x) in PADS.iter().enumerate() {
            if !self.pad_used[i] && self.on_ground && right > *x && left < *x+44.0 {
                self.player_velocity=-1050.0; self.on_ground=false;
                self.pad_used[i]=true; self.last_event=2;
            }
        }
        if self.world_position >= LEVEL_LENGTH {
            self.world_position=LEVEL_LENGTH; self.status=2;
        }
        self.status
    }

    pub fn jump(&mut self) -> bool {
        if self.status != 0 || self.ship_mode { return false; }
        let cx=self.world_position+PLAYER_SIZE/2.0;
        let cy=self.player_y+PLAYER_SIZE/2.0;
        for (i,(x,y)) in ORBS.iter().enumerate() {
            let dx=cx-*x; let dy=cy-*y;
            if !self.orb_used[i] && dx*dx+dy*dy <= 72.0*72.0 {
                self.player_velocity=-900.0; self.on_ground=false;
                self.orb_used[i]=true; self.last_event=1; return true;
            }
        }
        if !self.on_ground { return false; }
        self.player_velocity=JUMP_FORCE; self.on_ground=false; true
    }

    pub fn set_ship_thrust(&mut self, value: bool) { self.ship_thrust=value; }
    pub fn is_ship_mode(&self) -> bool { self.ship_mode }

    pub fn respawn(&mut self) {
        self.world_position=self.checkpoint;
        self.player_y=GROUND_Y-PLAYER_SIZE; self.player_velocity=0.0; self.on_ground=true;
        self.orb_used=[false;3]; self.pad_used=[false;3];
        self.ship_thrust=false; self.ship_mode=false; self.status=0;
    }

    pub fn restart_from_checkpoint(&mut self) {
        self.status=0;
        self.respawn();
    }

    pub fn reset(&mut self) {
        self.world_position=0.0; self.player_y=GROUND_Y-PLAYER_SIZE; self.player_velocity=0.0;
        self.on_ground=true; self.checkpoint=0.0; self.status=0; self.last_event=0;
        self.orb_used=[false;3]; self.pad_used=[false;3];
        self.ship_thrust=false; self.ship_mode=false;
    }

    pub fn set_practice_mode(&mut self, enabled: bool) {
        self.practice_mode=enabled;
        self.checkpoint=if enabled { self.world_position } else { 0.0 };
    }

    pub fn checkpoint_position(&self) -> f64 { self.checkpoint }
    pub fn progress(&self) -> u32 {
        ((self.world_position/LEVEL_LENGTH)*100.0).floor().clamp(0.0,100.0) as u32
    }
    pub fn world_position(&self) -> f64 { self.world_position }
    pub fn player_y(&self) -> f64 { self.player_y }
    pub fn player_velocity(&self) -> f64 { self.player_velocity }
    pub fn on_ground(&self) -> bool { self.on_ground }
    pub fn status(&self) -> u8 { self.status }
    pub fn last_event(&self) -> u8 { self.last_event }
    pub fn engine_version(&self) -> String { "Neon-game engine 0.5.0".to_string() }
}

impl Default for NeonEngine { fn default() -> Self { Self::new() } }

#[wasm_bindgen]
pub fn engine_version() -> String { "Neon-game engine 0.5.0".to_string() }

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn engine_starts_at_level_start() {
        let engine = NeonEngine::new();
        assert_eq!(engine.progress(), 0);
        assert_eq!(engine.status(), 0);
        assert!(engine.on_ground());
    }

    #[test]
    fn jump_requires_ground_contact() {
        let mut engine = NeonEngine::new();
        assert!(engine.jump());
        assert!(!engine.jump());
        engine.update(0.016);
        assert!(engine.player_y() < GROUND_Y - PLAYER_SIZE);
    }

    #[test]
    fn normal_collision_ends_the_run() {
        let mut engine = NeonEngine::new();
        engine.world_position = 650.0;
        assert_eq!(engine.update(0.0), 1);
        assert_eq!(engine.status(), 1);
    }

    #[test]
    fn practice_collision_respawns_at_checkpoint() {
        let mut engine = NeonEngine::new();
        engine.set_practice_mode(true);
        engine.world_position = 1400.0;
        engine.update(0.0);
        assert_eq!(engine.checkpoint_position(), 1400.0);

        engine.world_position = 650.0;
        assert_eq!(engine.update(0.0), 3);
        assert_eq!(engine.status(), 0);
        assert_eq!(engine.world_position(), 1400.0);
    }

    #[test]
    fn ship_thrust_moves_the_player_upward() {
        let mut engine = NeonEngine::new();
        engine.world_position = 2500.0;
        engine.update(0.0);
        assert!(engine.is_ship_mode());
        engine.set_ship_thrust(true);
        engine.update(0.033);
        assert!(engine.player_velocity() < 0.0);
    }

    #[test]
    fn reaching_level_end_completes_the_run() {
        let mut engine = NeonEngine::new();
        engine.world_position = LEVEL_LENGTH;
        assert_eq!(engine.update(0.0), 2);
        assert_eq!(engine.progress(), 100);
    }
}
