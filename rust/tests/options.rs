//! The options of `demo-app/tests/Fixtures/modal-options.json`, which the PHP tests in
//! `demo-app/tests/Unit/ModalOptionsFixturesTest.php` build as well.

use std::time::Duration;

use inertiaui_modal::{
    ModalConfig, ModalPosition, ModalRole, ModalScroll, ModalVisit, QueryStringArrayFormat,
};
use serde_json::{Value, json};

fn options(name: &str) -> Value {
    match name {
        "a config with every frontend default" => json!(ModalConfig::new()),
        "a modal" => json!(ModalConfig::new().modal()),
        "a slideover on the left with its classes" => json!(
            ModalConfig::new()
                .slideover()
                .left()
                .max_width("3xl")
                .part_classes([("panel", "p-8 bg-white"), ("title", " text-xl font-bold ")])
                .part_class("description", "text-sm")
                .without_part_class("description")
        ),
        "a modal that only closes explicitly" => json!(
            ModalConfig::new()
                .modal()
                .close_button(false)
                .close_explicitly(true)
                .close_on_click_outside(false)
                .blocking(false)
                .center()
        ),
        "a modal at the top" => json!(ModalConfig::new().top()),
        "a slideover on the right" => json!(ModalConfig::new().slideover().right()),
        "a modal at the bottom" => json!(ModalConfig::new().position(ModalPosition::Bottom)),
        "a modal with a stack style of its own" => json!(ModalConfig::new().modal().stack("fan")),
        "an alert dialog" => json!(ModalConfig::new().role(ModalRole::AlertDialog)),
        "a modal with the dialog role that scrolls inside" => json!(
            ModalConfig::new()
                .modal()
                .role(ModalRole::Dialog)
                .scroll(ModalScroll::Inside)
        ),
        "a slideover that scrolls outside" => {
            json!(ModalConfig::new().slideover().scroll(ModalScroll::Outside))
        }
        "a modal with Escape turned off and focus targets" => json!(
            ModalConfig::new()
                .modal()
                .close_on_escape(false)
                .initial_focus("#email")
                .final_focus(r#"[data-row="5"] .edit"#)
        ),
        "a slideover at the bottom" => json!(ModalConfig::new().slideover().bottom()),
        "a fullscreen modal at the full width" => json!(
            ModalConfig::new()
                .modal()
                .max_width("full")
                .fullscreen(true)
        ),
        "a modal that fills the screen below md" => {
            json!(ModalConfig::new().fullscreen_below("md"))
        }
        "a modal that never fills the screen" => {
            json!(ModalConfig::new().without_fullscreen_below())
        }
        "a slideover that does not close on a swipe" => {
            json!(ModalConfig::new().slideover().swipe_to_close(false))
        }
        "a modal that shows as a sheet below md" => json!(ModalConfig::new().sheet_below("md")),
        "a modal that never shows as a sheet" => json!(ModalConfig::new().without_sheet_below()),
        "a modal that reloads what is beneath it once it closes" => {
            json!(ModalConfig::new().reload_on_close(true))
        }
        "a modal that reloads some props beneath it once it closes" => {
            json!(ModalConfig::new().reload_on_close_only(["invoices", "total"]))
        }
        "a modal that reloads the props beneath it but some once it closes" => {
            json!(ModalConfig::new().reload_on_close_except(["activity"]))
        }
        "a visit with every frontend default" => json!(ModalVisit::new()),
        "a visit with every option" => json!(
            ModalVisit::new()
                .method("post")
                .navigate(true)
                .replace(true)
                .data(json!({ "name": "Taylor", "roles": [1, 2] }))
                .headers([("X-Team", "7")])
                .config(
                    ModalConfig::new()
                        .slideover()
                        .right()
                        .stack("dim")
                        .role(ModalRole::AlertDialog)
                        .scroll(ModalScroll::Inside)
                )
                .query_string_array_format(QueryStringArrayFormat::Indices)
                .progress_delay(Duration::from_millis(500))
                .instant(true)
        ),
        "a visit without a progress bar" => json!(ModalVisit::new().without_progress()),
        "a visit with empty data and headers" => {
            json!(ModalVisit::new().data(json!({})).headers::<&str, &str>([]))
        }
        "a visit that turns off navigate, replace, and instant" => json!(
            ModalVisit::new()
                .navigate(false)
                .replace(false)
                .instant(false)
                .query_string_array_format(QueryStringArrayFormat::Brackets)
        ),
        name => panic!("the fixture `{name}` has no options in this test"),
    }
}

#[test]
fn options_match_the_shared_fixtures() {
    let fixtures: Vec<Value> = serde_json::from_str(include_str!(
        "../../demo-app/tests/Fixtures/modal-options.json"
    ))
    .unwrap();
    assert_eq!(fixtures.len(), 27);

    for fixture in fixtures {
        let name = fixture["name"].as_str().unwrap();

        assert_eq!(options(name), fixture["options"], "{name}");
    }
}

#[test]
fn reload_options_combine_in_either_order_and_a_boolean_resets_them() {
    for config in [
        ModalConfig::new()
            .reload_on_close_all()
            .reload_on_close_only(["invoices", "total"])
            .reload_on_close_except(["activity"])
            .close_on_reload_error([404, 410]),
        ModalConfig::new()
            .close_on_reload_error([404, 410])
            .reload_on_close_except(["activity"])
            .reload_on_close_only(["invoices", "total"])
            .reload_on_close_all(),
    ] {
        assert_eq!(
            json!(config)["reloadOnClose"],
            json!({
                "all": true,
                "only": ["invoices", "total"],
                "except": ["activity"],
                "closeOnError": [404, 410],
            })
        );
        assert_eq!(
            json!(config.clone().reload_on_close(false))["reloadOnClose"],
            false
        );
        assert_eq!(json!(config.reload_on_close(true))["reloadOnClose"], true);
    }

    assert_eq!(
        json!(
            ModalConfig::new()
                .reload_on_close(false)
                .reload_on_close_all()
        )["reloadOnClose"],
        json!({ "all": true })
    );
    assert_eq!(
        json!(ModalConfig::new().close_on_reload_error([404]))["reloadOnClose"],
        json!({ "closeOnError": [404] })
    );
    assert_eq!(
        json!(
            ModalConfig::new()
                .reload_on_close_all()
                .close_on_reload_error([404])
                .close_on_reload_error([])
        )["reloadOnClose"],
        json!({ "all": true, "closeOnError": [] })
    );
}

#[test]
fn the_options_keep_the_order_of_laravel_php() {
    let visit = serde_json::to_string(&ModalVisit::new()).unwrap();

    assert_eq!(
        visit,
        r#"{"method":null,"navigate":null,"replace":null,"data":null,"headers":null,"config":null,"queryStringArrayFormat":null,"progress":null,"instant":null}"#
    );
    let config = serde_json::to_string(&ModalConfig::new()).unwrap();

    assert_eq!(
        config,
        r#"{"type":null,"modal":false,"slideover":false,"closeButton":null,"closeExplicitly":null,"closeOnClickOutside":null,"closeOnEscape":null,"initialFocus":null,"finalFocus":null,"blocking":null,"maxWidth":null,"partClasses":null,"position":null,"stack":null,"role":null,"scroll":null,"fullscreen":null,"fullscreenBelow":null,"swipeToClose":null,"sheetBelow":null,"reloadOnClose":null}"#
    );
}

#[test]
#[should_panic(
    expected = "Invalid max width provided. Please use a value between sm and 7xl, or full."
)]
fn a_max_width_outside_tailwinds_names_panics() {
    let _ = ModalConfig::new().max_width("8xl");
}

#[test]
fn every_tailwind_width_is_a_max_width() {
    for width in [
        "sm", "md", "lg", "xl", "2xl", "3xl", "4xl", "5xl", "6xl", "7xl", "full",
    ] {
        assert_eq!(
            json!(ModalConfig::new().max_width(width))["maxWidth"],
            width
        );
    }
}

#[test]
#[should_panic(expected = "Invalid breakpoint provided. Please use sm, md, lg, xl, or 2xl.")]
fn a_breakpoint_outside_tailwinds_names_panics() {
    let _ = ModalConfig::new().fullscreen_below("3xl");
}

#[test]
fn every_tailwind_breakpoint_fills_the_screen_below_it() {
    for breakpoint in ["sm", "md", "lg", "xl", "2xl"] {
        assert_eq!(
            json!(ModalConfig::new().fullscreen_below(breakpoint))["fullscreenBelow"],
            breakpoint
        );
    }
}

#[test]
#[should_panic(expected = "Invalid breakpoint provided. Please use sm, md, lg, xl, or 2xl.")]
fn a_sheet_breakpoint_outside_tailwinds_names_panics() {
    let _ = ModalConfig::new().sheet_below("3xl");
}

#[test]
fn every_tailwind_breakpoint_shows_a_sheet_below_it() {
    for breakpoint in ["sm", "md", "lg", "xl", "2xl"] {
        assert_eq!(
            json!(ModalConfig::new().sheet_below(breakpoint))["sheetBelow"],
            breakpoint
        );
    }
}

#[test]
fn swipe_to_close_sends_the_value_it_takes() {
    assert_eq!(
        json!(ModalConfig::new().swipe_to_close(true))["swipeToClose"],
        true
    );
}
