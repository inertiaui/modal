//! The requests of `demo-app/tests/Feature/ModalTest.php`, against an application with the
//! `ModalServiceProvider`.

use inertiaui_modal::testing::AssertModal;
use inertiaui_modal::{CloseModal, Modal, ModalServiceProvider, modal};
use laravel::http::{Redirect, Request};
use laravel::inertia::{self, RootPage, props};
use laravel::routing::Params;
use laravel::testing::prelude::*;
use laravel::validation::Valid;
use laravel::view::Html;
use serde_json::json;

#[derive(Debug)]
struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    fn root_view(&self, page: &RootPage<'_>) -> laravel::Result<Html> {
        Ok(Html::raw(format!(
            "<!doctype html><html><head>{}</head><body>{}</body></html>",
            page.head(),
            page.body()
        )))
    }
}

#[laravel::input]
#[validate(anyone)]
#[derive(Debug)]
struct UpdateUser {
    #[validate(required)]
    name: String,
    #[validate(required, email)]
    email: String,
}

enum ModalPage {
    EditUser,
}

/// A value a modal closes with, as a model would be.
#[derive(Debug, serde::Serialize)]
struct Role {
    id: i64,
}

impl From<ModalPage> for String {
    fn from(page: ModalPage) -> Self {
        match page {
            ModalPage::EditUser => "EditUser".into(),
        }
    }
}

async fn index() -> inertia::Page {
    inertia::render("Users", ())
}

async fn show(Params(id): Params<u64>) -> inertia::Page {
    inertia::render("ShowUser", props! { user => json!({ "id": id }) })
}

async fn edit(Params(id): Params<u64>) -> Modal {
    modal(
        "EditUser",
        props! {
            user => json!({ "id": id }),
            roles => json!({ "1": "Admin", "2": "Editor" }),
        },
    )
    .base_route(index, ())
}

async fn update(Valid(_user): Valid<UpdateUser>) -> Redirect {
    Redirect::back().with("message", "User updated successfully!")
}

fn application() -> Application {
    Application::configure()
        .for_testing(env!("CARGO_MANIFEST_DIR"))
        .with_providers(|providers| {
            providers.add(ModalServiceProvider);
        })
        .with_middleware(|middleware, _| {
            middleware.web(|web| {
                web.append(inertia::middleware(HandleInertiaRequests));
            });
        })
        .with_routing(|routing, _| {
            routing.web(|routes| {
                routes.get("/users", index);
                routes.get("/users/{user}", show);
                routes.get("/users/{user}/edit", edit);
                routes.put("/users/{user}", update);
                routes.get("/roles/create", || async {
                    modal("CreateRole", props! { name => "Test Name" })
                });
                routes.get("/tests/blade-page", || async {
                    Html::raw("<p>A page without Inertia</p>")
                });
                routes.get("/tests/enum-modal", || async {
                    modal(ModalPage::EditUser, json!({ "user": { "id": 1 } })).replace(true)
                });
                routes.get("/tests/show-modal", || async {
                    modal("ShowUser", ()).base_route(show, 5)
                });
                routes.get("/tests/missing-route-modal", || async {
                    modal("ShowUser", ()).base_route(edit, ())
                });
                routes.get("/tests/referer", |request: Request| async move {
                    request.header("referer").unwrap_or_default().to_owned()
                });
                routes.put("/tests/back-to-roles", || async {
                    Redirect::back().with_fragment("roles")
                });
                routes.put("/tests/back-to-tab", || async {
                    Redirect::back().with_query(json!({ "tab": "roles" }))
                });
                routes.post("/tests/close-modal", || async {
                    Redirect::back().close_modal()
                });
                routes.post("/tests/close-all-modals", || async {
                    Redirect::back().close_all_modals()
                });
                routes.post("/tests/close-modal-function", || async {
                    inertiaui_modal::close_modal()?;

                    Ok::<_, laravel::Error>(Redirect::back())
                });
                routes.post("/tests/close-levels", || async {
                    Redirect::back().close_modals_with(2, json!({ "id": 5 }))
                });
                routes.post("/tests/close-all-with-result", || async {
                    Redirect::back().close_all_modals_with("done")
                });
                routes.post("/tests/close-with-struct", || async {
                    Redirect::back().close_modal_with(Role { id: 6 })
                });
                routes.post("/tests/close-with-false", || async {
                    Redirect::back().close_modal_with(false)
                });
                routes.post("/tests/close-with-none", || async {
                    Redirect::back().close_modal_with(None::<Role>)
                });
                routes.post("/tests/close-all-with-none", || async {
                    Redirect::back().close_all_modals_with(())
                });
                routes.post("/tests/close-one-level", || async {
                    Redirect::back().close_modals(1)
                });
                routes.post("/tests/close-two-levels", || async {
                    Redirect::back().close_modals(2)
                });
                routes.post("/tests/close-from-action", || async {
                    inertiaui_modal::close_modals_with(3, json!({ "saved": true }))?;

                    Ok::<_, laravel::Error>(Redirect::back().with("message", "Saved"))
                });
                routes.post("/tests/close-all-from-action", || async {
                    inertiaui_modal::close_all_modals()?;

                    Ok::<_, laravel::Error>(Redirect::back())
                });
            });
        })
        .create()
}

#[laravel::test(app = application)]
async fn it_renders_a_direct_visit_as_a_page_marked_with_its_base_url(app: Application) {
    app.get("/users/1/edit")
        .await
        .assert_ok()
        .assert_modal("EditUser")
        .assert_modal_base_url("/users")
        .assert_inertia()
        .equals("user.id", 1)
        .has("roles")
        .equals(
            Modal::PROP,
            json!({ "baseUrl": "/users", "replace": false }),
        );
}

#[laravel::test(app = application)]
async fn it_uses_the_base_url_of_the_open_modal_stack(app: Application) {
    app.get("/users/1/edit")
        .header("X-Inertia", "true")
        .header(Modal::HEADER_MODAL, "modal-1")
        .header(Modal::HEADER_BASE_URL, "http://localhost/visit?page=2")
        .await
        .assert_ok()
        .assert_header("x-inertia", "true")
        .assert_modal("EditUser")
        .assert_modal_base_url("/visit?page=2")
        .assert_inertia()
        .equals("user.id", 1);
}

#[laravel::test(app = application)]
async fn it_takes_the_referer_as_the_base_url_without_rendering_it(app: Application) {
    app.get("/users/1/edit")
        .header("X-Inertia", "true")
        .from("http://localhost/tests/blade-page")
        .await
        .assert_ok()
        .assert_modal("EditUser")
        .assert_modal_base_url("/tests/blade-page");
}

#[laravel::test(app = application)]
async fn it_ignores_the_referer_of_direct_visits(app: Application) {
    app.get("/users/1/edit")
        .from("http://localhost/dashboard")
        .await
        .assert_modal_base_url("/users");
}

#[laravel::test(app = application)]
async fn it_ignores_urls_from_the_browser_on_another_origin(app: Application) {
    app.get("/users/1/edit")
        .header("X-Inertia", "true")
        .header(Modal::HEADER_BASE_URL, "https://evil.test/phish")
        .from("http://localhost:8080/dashboard")
        .await
        .assert_modal_base_url("/users");

    app.get("/users/1/edit")
        .header("X-Inertia", "true")
        .header(Modal::HEADER_BASE_URL, "/\\evil.test/phish")
        .await
        .assert_modal_base_url("/users");
}

#[laravel::test(app = application)]
async fn it_renders_without_a_base_url_when_none_is_known(app: Application) {
    app.get("/roles/create")
        .await
        .assert_ok()
        .assert_modal("CreateRole")
        .assert_modal_base_url(None);
}

#[laravel::test(app = application)]
async fn it_accepts_what_inertia_render_accepts(app: Application) {
    app.get("/tests/enum-modal")
        .await
        .assert_modal("EditUser")
        .assert_inertia()
        .equals("user.id", 1)
        .equals("_inertiaui_modal.replace", true);
}

#[laravel::test(app = application)]
async fn it_turns_the_route_of_a_handler_into_a_path(app: Application) {
    app.get("/tests/show-modal")
        .await
        .assert_modal_base_url("/users/5");

    app.get("/tests/missing-route-modal")
        .await
        .assert_server_error();
}

#[laravel::test(app = application)]
async fn back_returns_to_the_base_url_of_the_open_modals(app: Application) {
    app.put("/users/1")
        .from("http://localhost/users/1/edit")
        .header(Modal::HEADER_BASE_URL, "http://localhost/users?page=2")
        .await
        .assert_redirect_to("http://localhost/users?page=2")
        .assert_invalid(&["name"]);

    app.put("/users/1")
        .from("http://localhost/users/1/edit")
        .header(Modal::HEADER_BASE_URL, "http://localhost/users")
        .form([("name", "Updated"), ("email", "updated@example.com")])
        .await
        .assert_redirect_to("http://localhost/users")
        .assert_session_has("message", "User updated successfully!");
}

#[laravel::test(app = application)]
async fn back_returns_to_the_base_url_of_an_inertia_visit(app: Application) {
    let response = app
        .put("/users/1")
        .from("http://localhost/users/1/edit")
        .header("X-Inertia", "true")
        .header(Modal::HEADER_BASE_URL, "http://localhost/users")
        .await;

    response
        .assert_status(303)
        .assert_redirect_to("http://localhost/users");
}

#[laravel::test(app = application)]
async fn handlers_read_the_base_url_as_the_referer(app: Application) {
    app.get("/tests/referer")
        .from("http://localhost/users/1/edit")
        .header(Modal::HEADER_BASE_URL, "http://localhost/users?page=2")
        .await
        .assert_see("http://localhost/users?page=2");

    app.get("/tests/referer")
        .from("http://localhost/users/1/edit")
        .header(Modal::HEADER_BASE_URL, "https://evil.test/users")
        .await
        .assert_see("http://localhost/users/1/edit");
}

#[laravel::test(app = application)]
async fn back_ignores_a_base_url_on_another_origin(app: Application) {
    app.put("/users/1")
        .from("http://localhost/users/1/edit")
        .header(Modal::HEADER_BASE_URL, "https://evil.test/users")
        .await
        .assert_redirect_to("http://localhost/users/1/edit");
}

#[laravel::test(app = application)]
async fn a_redirect_can_close_modals(app: Application) {
    app.post("/tests/close-modal")
        .await
        .assert_redirect()
        .assert_session_has(
            "inertia.flash_data",
            json!({ ModalServiceProvider::FLASH_CLOSE: "top" }),
        );

    app.post("/tests/close-all-modals")
        .await
        .assert_session_has(
            "inertia.flash_data",
            json!({ ModalServiceProvider::FLASH_CLOSE: "all" }),
        );

    app.post("/tests/close-modal-function")
        .await
        .assert_session_has(
            "inertia.flash_data",
            json!({ ModalServiceProvider::FLASH_CLOSE: "top" }),
        );
}

#[laravel::test(app = application)]
async fn a_redirect_can_close_several_modals_with_a_result_for_the_lowest(app: Application) {
    let close = |instruction| json!({ ModalServiceProvider::FLASH_CLOSE: instruction });

    app.post("/tests/close-levels")
        .await
        .assert_redirect()
        .assert_session_has(
            "inertia.flash_data",
            close(json!({ "levels": 2, "result": { "id": 5 } })),
        );

    // Closing all modals ignores the levels
    app.post("/tests/close-all-with-result")
        .await
        .assert_session_has(
            "inertia.flash_data",
            close(json!({ "all": true, "result": "done" })),
        );

    app.post("/tests/close-with-struct")
        .await
        .assert_session_has(
            "inertia.flash_data",
            close(json!({ "levels": 1, "result": { "id": 6 } })),
        );

    // Only a result that serializes to null leaves the result out
    app.post("/tests/close-with-false")
        .await
        .assert_session_has(
            "inertia.flash_data",
            close(json!({ "levels": 1, "result": false })),
        );

    app.post("/tests/close-with-none")
        .await
        .assert_session_has("inertia.flash_data", close(json!("top")));

    app.post("/tests/close-all-with-none")
        .await
        .assert_session_has("inertia.flash_data", close(json!("all")));

    // Without a result, closing the top modal sends the same instruction as close_modal()
    app.post("/tests/close-one-level")
        .await
        .assert_session_has("inertia.flash_data", close(json!("top")));

    app.post("/tests/close-two-levels")
        .await
        .assert_session_has("inertia.flash_data", close(json!({ "levels": 2 })));
}

#[laravel::test(app = application)]
async fn the_functions_can_close_modals_from_any_response(app: Application) {
    app.post("/tests/close-from-action")
        .await
        .assert_session_has("message", "Saved")
        .assert_session_has(
            "inertia.flash_data",
            json!({ ModalServiceProvider::FLASH_CLOSE: { "levels": 3, "result": { "saved": true } } }),
        );

    app.post("/tests/close-all-from-action")
        .await
        .assert_session_has(
            "inertia.flash_data",
            json!({ ModalServiceProvider::FLASH_CLOSE: "all" }),
        );
}

#[test]
#[should_panic(expected = "Closing modals needs at least one level, 0 given.")]
fn closing_modals_needs_at_least_one_level() {
    let _ = inertiaui_modal::close_modals(0);
}

#[laravel::test(app = application)]
async fn the_page_after_the_redirect_carries_the_close_instruction(app: Application) {
    app.post("/tests/close-all-modals")
        .from("http://localhost/users")
        .follow_redirects()
        .await
        .assert_inertia()
        .component("Users")
        .flash(ModalServiceProvider::FLASH_CLOSE, "all");
}

#[laravel::test(app = application)]
async fn back_keeps_what_the_redirect_adds(app: Application) {
    app.put("/tests/back-to-tab")
        .from("http://localhost/users/1/edit")
        .header(Modal::HEADER_BASE_URL, "http://localhost/users?page=2")
        .await
        .assert_redirect_to("http://localhost/users?page=2&tab=roles");

    app.put("/tests/back-to-roles")
        .from("http://localhost/users/1/edit")
        .header("X-Inertia", "true")
        .header(Modal::HEADER_BASE_URL, "http://localhost/users")
        .await
        .assert_status(409)
        .assert_header("x-inertia-redirect", "http://localhost/users#roles");
}

fn application_without_the_provider() -> Application {
    Application::configure()
        .for_testing(env!("CARGO_MANIFEST_DIR"))
        .with_middleware(|middleware, _| {
            middleware.web(|web| {
                web.append(inertia::middleware(HandleInertiaRequests));
            });
        })
        .with_routing(|routing, _| {
            routing.web(|routes| {
                routes.get("/roles/create", || async { modal("CreateRole", ()) });
                routes.get("/users", index);
            });
        })
        .create()
}

#[laravel::test(app = application_without_the_provider)]
async fn a_modal_needs_the_middleware(app: Application) {
    app.get("/users").await.assert_ok();

    app.get("/roles/create").await.assert_server_error();
}
