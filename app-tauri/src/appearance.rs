use serde::Serialize;

#[derive(Debug, Clone, Copy, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum BodyType {
    Athletic,
    Average,
    Broad,
}

#[derive(Debug, Clone, Copy, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum OutfitStyle {
    Tracksuit,
    Blazer,
    RainCoat,
}

#[derive(Debug, Clone, Serialize)]
pub struct ManagerAppearance {
    pub seed: u64,
    pub body_type: BodyType,
    pub outfit_style: OutfitStyle,
    pub hair_id: u16,
    pub beard_id: u16,
    pub primary_hex: String,
    pub secondary_hex: String,
}

fn next_u64(state: &mut u64) -> u64 {
    *state = state.wrapping_add(0x9E37_79B9_7F4A_7C15);
    let mut z = *state;
    z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
    z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
    z ^ (z >> 31)
}

#[tauri::command]
pub fn get_manager_appearance(seed: Option<u64>) -> ManagerAppearance {
    let base_seed = seed.unwrap_or(2026_01);
    let mut rng = base_seed;

    let body_type = match next_u64(&mut rng) % 3 {
        0 => BodyType::Athletic,
        1 => BodyType::Average,
        _ => BodyType::Broad,
    };

    let outfit_style = match next_u64(&mut rng) % 3 {
        0 => OutfitStyle::Tracksuit,
        1 => OutfitStyle::Blazer,
        _ => OutfitStyle::RainCoat,
    };

    let hair_id = (next_u64(&mut rng) % 4) as u16;
    let beard_id = (next_u64(&mut rng) % 3) as u16;

    let palette = [
        ("#0f5132", "#1e2220"),
        ("#1b2838", "#141615"),
        ("#2c302e", "#1f2824"),
        ("#6b1d28", "#2f3640"),
    ];
    let (primary, secondary) = palette[(next_u64(&mut rng) as usize) % palette.len()];

    ManagerAppearance {
        seed: base_seed,
        body_type,
        outfit_style,
        hair_id,
        beard_id,
        primary_hex: primary.to_string(),
        secondary_hex: secondary.to_string(),
    }
}
