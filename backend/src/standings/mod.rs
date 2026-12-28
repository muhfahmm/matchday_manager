use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StandingsRequest {
    pub teams: Vec<String>,
    pub matches: Vec<StandingsMatch>,
    #[serde(default)]
    pub zones_by_position: HashMap<usize, String>,
    #[serde(default)]
    pub default_zone: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StandingsMatch {
    pub home: String,
    pub away: String,
    pub home_score: u32,
    pub away_score: u32,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StandingRow {
    pub pos: usize,
    pub club: String,
    pub played: u32,
    pub won: u32,
    pub drawn: u32,
    pub lost: u32,
    pub gf: u32,
    pub ga: u32,
    pub gd: i64,
    pub pts: u32,
    pub form: Vec<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub zone: Option<String>,
}

#[derive(Default)]
struct TeamStats {
    played: u32,
    won: u32,
    drawn: u32,
    lost: u32,
    gf: u32,
    ga: u32,
    pts: u32,
    form: Vec<String>,
}

pub fn calculate_standings(request: StandingsRequest) -> Result<Vec<StandingRow>, String> {
    let mut teams = Vec::<String>::new();
    let mut team_keys = HashMap::<String, usize>::new();
    let mut stats = Vec::<TeamStats>::new();

    for club in request.teams {
        let key = normalize(&club);
        if key.is_empty() || team_keys.contains_key(&key) {
            continue;
        }
        team_keys.insert(key, teams.len());
        teams.push(club);
        stats.push(TeamStats::default());
    }

    for game in request.matches {
        let home_key = normalize(&game.home);
        let away_key = normalize(&game.away);
        let home_index = *team_keys
            .get(&home_key)
            .ok_or_else(|| format!("Unknown home team: {}", game.home))?;
        let away_index = *team_keys
            .get(&away_key)
            .ok_or_else(|| format!("Unknown away team: {}", game.away))?;
        if home_index == away_index {
            return Err(format!("A team cannot play itself: {}", game.home));
        }

        stats[home_index].played += 1;
        stats[away_index].played += 1;
        stats[home_index].gf += game.home_score;
        stats[home_index].ga += game.away_score;
        stats[away_index].gf += game.away_score;
        stats[away_index].ga += game.home_score;

        match game.home_score.cmp(&game.away_score) {
            std::cmp::Ordering::Greater => {
                stats[home_index].won += 1;
                stats[home_index].pts += 3;
                push_form(&mut stats[home_index].form, "W");
                stats[away_index].lost += 1;
                push_form(&mut stats[away_index].form, "L");
            }
            std::cmp::Ordering::Less => {
                stats[away_index].won += 1;
                stats[away_index].pts += 3;
                push_form(&mut stats[away_index].form, "W");
                stats[home_index].lost += 1;
                push_form(&mut stats[home_index].form, "L");
            }
            std::cmp::Ordering::Equal => {
                stats[home_index].drawn += 1;
                stats[away_index].drawn += 1;
                stats[home_index].pts += 1;
                stats[away_index].pts += 1;
                push_form(&mut stats[home_index].form, "D");
                push_form(&mut stats[away_index].form, "D");
            }
        }
    }

    let mut rows: Vec<_> = teams
        .into_iter()
        .zip(stats)
        .map(|(club, stats)| StandingRow {
            pos: 0,
            club,
            played: stats.played,
            won: stats.won,
            drawn: stats.drawn,
            lost: stats.lost,
            gf: stats.gf,
            ga: stats.ga,
            gd: i64::from(stats.gf) - i64::from(stats.ga),
            pts: stats.pts,
            form: stats.form,
            zone: None,
        })
        .collect();

    rows.sort_by(|left, right| {
        right
            .pts
            .cmp(&left.pts)
            .then_with(|| right.gd.cmp(&left.gd))
            .then_with(|| right.gf.cmp(&left.gf))
            .then_with(|| left.club.to_lowercase().cmp(&right.club.to_lowercase()))
    });

    for (index, row) in rows.iter_mut().enumerate() {
        row.pos = index + 1;
        row.zone = request
            .zones_by_position
            .get(&row.pos)
            .cloned()
            .or_else(|| request.default_zone.clone());
    }

    Ok(rows)
}

fn push_form(form: &mut Vec<String>, result: &str) {
    form.push(result.to_owned());
    if form.len() > 5 {
        form.remove(0);
    }
}

fn normalize(club: &str) -> String {
    let normalized = club
        .to_lowercase()
        .replace("manchester", "man")
        .replace("nottingham forest", "nottm forest")
        .replace("wolverhampton wanderers", "wolves")
        .replace("brighton and hove albion", "brighton")
        .replace("brighton & hove albion", "brighton")
        .replace("newcastle united", "newcastle")
        .replace("tottenham hotspur", "tottenham")
        .replace("west ham united", "west ham");
    normalized
        .chars()
        .filter(|character| character.is_ascii_alphanumeric())
        .flat_map(char::to_lowercase)
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn calculates_and_orders_standings_from_match_results() {
        let rows = calculate_standings(StandingsRequest {
            teams: vec![
                "Arsenal".to_owned(),
                "Chelsea".to_owned(),
                "Liverpool".to_owned(),
            ],
            matches: vec![
                StandingsMatch {
                    home: "Arsenal".to_owned(),
                    away: "Chelsea".to_owned(),
                    home_score: 2,
                    away_score: 0,
                },
                StandingsMatch {
                    home: "Liverpool".to_owned(),
                    away: "Arsenal".to_owned(),
                    home_score: 1,
                    away_score: 1,
                },
            ],
            zones_by_position: HashMap::from([(1, "ucl".to_owned())]),
            default_zone: None,
        })
        .unwrap();

        assert_eq!(rows[0].club, "Arsenal");
        assert_eq!(rows[0].played, 2);
        assert_eq!(rows[0].pts, 4);
        assert_eq!(rows[0].zone.as_deref(), Some("ucl"));
        assert_eq!(rows[1].club, "Liverpool");
        assert_eq!(rows[2].club, "Chelsea");
    }
}
