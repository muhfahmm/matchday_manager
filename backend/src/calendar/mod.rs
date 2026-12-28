use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CalendarRequest {
    pub current_date: String,
    pub fixtures: Vec<CalendarFixture>,
}

#[derive(Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CalendarFixture {
    pub id: String,
    pub date: String,
    #[serde(flatten)]
    pub fields: BTreeMap<String, serde_json::Value>,
}

pub fn process_calendar(mut request: CalendarRequest) -> Result<Vec<CalendarFixture>, String> {
    parse_date(&request.current_date)?;
    for fixture in &request.fixtures {
        parse_date(&fixture.date).map_err(|error| format!("Fixture {}: {error}", fixture.id))?;
    }

    request.fixtures.sort_by(|left, right| {
        left.date
            .cmp(&right.date)
            .then_with(|| string_field(left, "time").cmp(&string_field(right, "time")))
            .then_with(|| left.id.cmp(&right.id))
    });

    let next_index = request.fixtures.iter().position(|fixture| {
        let status = string_field(fixture, "status");
        status != "played" && status != "postponed" && fixture.date >= request.current_date
    });

    let mut previous_date: Option<String> = None;
    for (index, fixture) in request.fixtures.iter_mut().enumerate() {
        let days_from_now =
            date_difference(&request.current_date, &fixture.date).unwrap_or_default();
        fixture.fields.insert(
            "daysFromNow".to_owned(),
            serde_json::Value::from(days_from_now),
        );

        if let Some(previous) = &previous_date {
            let rest_days = date_difference(previous, &fixture.date).unwrap_or_default();
            fixture
                .fields
                .insert("restDays".to_owned(), serde_json::Value::from(rest_days));
        }
        previous_date = Some(fixture.date.clone());

        let status = string_field(fixture, "status");
        if status != "played" && status != "postponed" {
            fixture.fields.insert(
                "status".to_owned(),
                serde_json::Value::String(
                    if Some(index) == next_index {
                        "next"
                    } else {
                        "upcoming"
                    }
                    .to_owned(),
                ),
            );
        }
    }

    Ok(request.fixtures)
}

fn string_field(fixture: &CalendarFixture, field: &str) -> String {
    fixture
        .fields
        .get(field)
        .and_then(serde_json::Value::as_str)
        .unwrap_or_default()
        .to_owned()
}

fn parse_date(date: &str) -> Result<(i64, u32, u32), String> {
    let parts: Vec<_> = date.split('-').collect();
    if parts.len() != 3 || parts[0].len() != 4 || parts[1].len() != 2 || parts[2].len() != 2 {
        return Err(format!("Invalid date: {date}"));
    }
    let year = parts[0]
        .parse::<i64>()
        .map_err(|_| format!("Invalid date: {date}"))?;
    let month = parts[1]
        .parse::<u32>()
        .map_err(|_| format!("Invalid date: {date}"))?;
    let day = parts[2]
        .parse::<u32>()
        .map_err(|_| format!("Invalid date: {date}"))?;
    let month_days = match month {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        2 if year % 4 == 0 && (year % 100 != 0 || year % 400 == 0) => 29,
        2 => 28,
        _ => return Err(format!("Invalid date: {date}")),
    };
    if day == 0 || day > month_days {
        return Err(format!("Invalid date: {date}"));
    }
    Ok((year, month, day))
}

fn ordinal(year: i64, month: u32, day: u32) -> i64 {
    let adjusted_year = year - i64::from(month <= 2);
    let era = adjusted_year.div_euclid(400);
    let year_of_era = adjusted_year - era * 400;
    let adjusted_month = i64::from(month) + if month > 2 { -3 } else { 9 };
    let day_of_year = (153 * adjusted_month + 2) / 5 + i64::from(day) - 1;
    let day_of_era = year_of_era * 365 + year_of_era / 4 - year_of_era / 100 + day_of_year;
    era * 146097 + day_of_era
}

fn date_difference(start: &str, end: &str) -> Result<i64, String> {
    let (start_year, start_month, start_day) = parse_date(start)?;
    let (end_year, end_month, end_day) = parse_date(end)?;
    Ok(ordinal(end_year, end_month, end_day) - ordinal(start_year, start_month, start_day))
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn sorts_fixtures_and_marks_first_future_game_as_next() {
        let fixtures = vec![
            serde_json::from_value(json!({
                "id": "later",
                "date": "2026-08-15",
                "status": "upcoming"
            }))
            .unwrap(),
            serde_json::from_value(json!({
                "id": "earlier",
                "date": "2026-08-10",
                "status": "upcoming"
            }))
            .unwrap(),
        ];
        let result = process_calendar(CalendarRequest {
            current_date: "2026-08-01".to_owned(),
            fixtures,
        })
        .unwrap();

        assert_eq!(result[0].id, "earlier");
        assert_eq!(
            result[0]
                .fields
                .get("status")
                .and_then(|value| value.as_str()),
            Some("next")
        );
        assert_eq!(
            result[1]
                .fields
                .get("status")
                .and_then(|value| value.as_str()),
            Some("upcoming")
        );
    }

    #[test]
    fn rejects_invalid_fixture_dates() {
        let fixture = serde_json::from_value(json!({
            "id": "invalid",
            "date": "2026-02-30",
            "status": "upcoming"
        }))
        .unwrap();
        assert!(process_calendar(CalendarRequest {
            current_date: "2026-02-01".to_owned(),
            fixtures: vec![fixture],
        })
        .is_err());
    }
}
