use inertiaui_modal::testing::AssertModal;
use laravel::testing::prelude::*;

use super::*;

fn app() -> Application {
    configure().for_testing(env!("CARGO_MANIFEST_DIR")).create()
}

#[laravel::test(app = app)]
async fn every_scenario_page_links_to_its_modal(app: Application) {
    app.get("/issues")
        .await
        .assert_inertia()
        .component("Issues/Index")
        .has_count("scenarios", SCENARIOS.len());

    for (issue, href) in [
        (156, "/issues/156/modal"),
        (184, "/issues/184/1"),
        (195, "/issues/195/1"),
        (215, "/issues/215/modal"),
        (228, "/issues/228/create"),
        (263, "/issues/263/expired"),
        (285, "/issues/285/error"),
        (294, "/issues/294/modal"),
        (298, "/issues/298/parent"),
    ] {
        app.get(format!("/issues/{issue}"))
            .await
            .assert_inertia()
            .component("Issues/Scenario")
            .equals("issue", issue)
            .equals("links.0.href", href);
    }
}

#[laravel::test(app = app)]
async fn the_modals_render_beneath_their_scenario(app: Application) {
    for (url, component, base_url) in [
        (
            "/issues/156/modal",
            "Issues/InfiniteScrollModal",
            "/issues/156",
        ),
        ("/issues/184/2", "Issues/StepModal", "/issues/184"),
        ("/issues/195/1", "Issues/StepModal", "/issues/195"),
        ("/issues/215/modal", "Issues/StepModal", "/issues/215"),
        (
            "/issues/228/create",
            "Issues/ServerCloseModal",
            "/issues/228",
        ),
        ("/issues/294/modal", "Issues/StepModal", "/issues/294"),
        ("/issues/298/child", "Issues/StepModal", "/issues/298"),
    ] {
        app.get(url)
            .await
            .assert_ok()
            .assert_modal(component)
            .assert_modal_base_url(base_url);
    }

    app.get("/issues/184/1")
        .await
        .assert_inertia()
        .equals("_inertiaui_modal.replace", false)
        .equals("next", "/issues/184/2");

    app.get("/issues/184/3")
        .await
        .assert_inertia()
        .equals("_inertiaui_modal.replace", true)
        .equals("next", Value::Null);
}

#[laravel::test(app = app)]
async fn the_server_closes_the_modal_once_the_form_is_valid(app: Application) {
    app.post("/issues/228")
        .header("X-Inertia", "true")
        .header(Modal::HEADER_BASE_URL, "/issues/228")
        .form([("name", "")])
        .await
        .assert_redirect_to("http://localhost/issues/228")
        .assert_invalid(&["name"])
        .assert_session_missing("inertia.flash_data");

    app.post("/issues/228")
        .header("X-Inertia", "true")
        .header(Modal::HEADER_BASE_URL, "/issues/228")
        .form([("name", "Report")])
        .follow_redirects()
        .await
        .assert_inertia()
        .component("Issues/Scenario")
        .equals("flash.message", "Created Report")
        .flash(ModalServiceProvider::FLASH_CLOSE, "top");
}

#[laravel::test(app = app)]
async fn a_modal_request_may_redirect_to_a_page(app: Application) {
    app.get("/issues/263/expired")
        .header("X-Inertia", "true")
        .follow_redirects()
        .await
        .assert_inertia()
        .component("Issues/Scenario")
        .equals("flash.message", "Your session expired, please try again.");
}

#[tokio::test]
#[ignore = "requires the frontend build"]
async fn laravel_serves_the_frontend_build() -> laravel::Result<()> {
    let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR"));
    let app = configure().for_testing(root).create();

    for asset in ["app.js", "app.css"] {
        let built = std::fs::read(root.join("public/build").join(asset))?;
        assert!(!built.is_empty());

        let response = app.get(format!("/build/{asset}")).await;
        response.assert_ok();
        assert!(
            response.text().as_bytes() == built,
            "Laravel returned different content for {asset}"
        );
    }

    Ok(())
}
