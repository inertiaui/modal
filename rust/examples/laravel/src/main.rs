//! A Laravel Rust app that serves the issue scenarios of the Inertia Modal demo app
//! (`demo-app/routes/issues.php`) with the same Vue pages, for the browser tests in `browser/`.

use std::process::ExitCode;

use inertiaui_modal::{CloseModal, Modal, ModalConfig, ModalServiceProvider, ModalVisit, modal};
use laravel::foundation::ApplicationBuilder;
use laravel::inertia::{self, Page, Props, RootPage, props};
use laravel::pagination::{Paginator, current_page};
use laravel::prelude::*;
use laravel::view::Html;
use serde_json::{Value, json};

struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    async fn share(&self, request: &Request) -> laravel::Result<Props> {
        let message: Option<String> = request.session()?.get("message");

        Ok(props! {
            name => "Inertia Modal for Laravel Rust",
            flash => json!({ "message": message }),
            auth => json!({ "user": null }),
        })
    }

    fn root_view(&self, page: &RootPage<'_>) -> laravel::Result<Html> {
        Ok(Html::raw(format!(
            r#"<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">{}<link rel="stylesheet" href="/build/app.css"><script type="module" src="/build/app.js"></script></head><body class="bg-gray-100 font-sans antialiased">{}</body></html>"#,
            page.head(),
            page.body()
        )))
    }
}

/// The scenarios this app serves, as the `/issues` page of the demo app lists them.
const SCENARIOS: [(u32, &str, &str); 10] = [
    (156, "InfiniteScroll in a modal", "/issues/156"),
    (
        184,
        "A server modal replaces the one it opened from",
        "/issues/184",
    ),
    (
        195,
        "Nested modals with navigate update the URL and the history",
        "/issues/195",
    ),
    (215, "Visiting a modal URL directly", "/issues/215/modal"),
    (
        228,
        "Closing a modal from the server after a form submission",
        "/issues/228",
    ),
    (
        263,
        "A modal request that redirects to a page",
        "/issues/263",
    ),
    (
        285,
        "A failed modal request shows the error dialog",
        "/issues/285",
    ),
    (
        294,
        "Once props aren't sent again when a modal reloads",
        "/issues/294",
    ),
    (298, "Reloading the top of nested modals", "/issues/298"),
    (343, "Reloading the whole stack on close", "/issues/343"),
];

/// A page with a link that opens the modal of a scenario.
fn scenario(issue: u32, href: &str, attrs: Value) -> Page {
    let title = SCENARIOS
        .iter()
        .find(|(number, ..)| *number == issue)
        .map_or("", |(_, title, _)| title);

    inertia::render(
        "Issues/Scenario",
        props! {
            issue,
            title,
            links => [json!({
                "label": "Open modal",
                "href": href,
                "testid": "open-modal",
                "attrs": attrs,
            })],
        },
    )
}

async fn index() -> Page {
    let scenarios: Vec<Value> = SCENARIOS
        .iter()
        .map(|(issue, title, href)| json!({ "issue": issue, "title": title, "href": href }))
        .collect();

    inertia::render("Issues/Index", props! { scenarios })
}

async fn infinite_scroll() -> Modal {
    let page = current_page();
    let users: Vec<Value> = (1..=12_u64)
        .skip(usize::try_from(page.saturating_sub(1) * 4).unwrap_or(usize::MAX))
        .take(4)
        .map(|id| json!({ "id": id, "name": format!("User {id}") }))
        .collect();

    modal(
        "Issues/InfiniteScrollModal",
        props! { users => inertia::scroll(Paginator::new(users, 12, 4, page)) },
    )
    .base_url("/issues/156")
}

async fn replacing_step(Params(step): Params<u32>) -> Modal {
    modal(
        "Issues/StepModal",
        props! {
            name => format!("step-{step}"),
            next => (step < 3).then(|| format!("/issues/184/{}", step + 1)),
        },
    )
    .replace(step > 1)
    .base_url("/issues/184")
}

async fn navigating_step(Params(step): Params<u32>) -> Modal {
    modal(
        "Issues/StepModal",
        props! {
            name => format!("step-{step}"),
            next => (step < 2).then(|| format!("/issues/195/{}", step + 1)),
            navigate => true,
        },
    )
    .base_url("/issues/195")
}

#[laravel::input]
#[validate(anyone)]
struct Something {
    #[validate(required)]
    name: String,
}

async fn create_something(Valid(something): Valid<Something>) -> Redirect {
    Redirect::back()
        .with("message", format!("Created {}", something.name))
        .close_modal()
}

async fn once_props() -> Modal {
    modal(
        "Issues/StepModal",
        props! {
            name => "once",
            random => laravel::str::random(16),
            token => inertia::once(async || laravel::str::random(16)),
        },
    )
    .base_url("/issues/294")
}

fn nested(name: &'static str) -> Modal {
    modal(
        "Issues/StepModal",
        props! {
            name,
            random => laravel::str::random(16),
            next => (name == "parent").then_some("/issues/298/child"),
        },
    )
    .base_url("/issues/298")
}

fn configure() -> ApplicationBuilder {
    Application::configure()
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
                routes.get("/", async || Redirect::to("/issues"));
                routes.get("/issues", index);

                routes.get("/issues/156", async || {
                    scenario(156, "/issues/156/modal", json!({}))
                });
                routes.get("/issues/156/modal", infinite_scroll);

                routes.get("/issues/184", async || {
                    scenario(184, "/issues/184/1", json!({}))
                });
                routes.get("/issues/184/{step}", replacing_step);

                routes.get("/issues/195", async || {
                    scenario(195, "/issues/195/1", json!({ "navigate": true }))
                });
                routes.get("/issues/195/{step}", navigating_step);

                routes.get("/issues/215", async || {
                    scenario(215, "/issues/215/modal", json!({ "navigate": true }))
                });
                routes.get("/issues/215/modal", async || {
                    modal("Issues/StepModal", props! { name => "direct" }).base_url("/issues/215")
                });

                routes.get("/issues/228", async || {
                    scenario(228, "/issues/228/create", json!({}))
                });
                routes.get("/issues/228/create", async || {
                    modal("Issues/ServerCloseModal", ()).base_url("/issues/228")
                });
                routes.post("/issues/228", create_something);

                routes.get("/issues/263", async || {
                    scenario(263, "/issues/263/expired", json!({}))
                });
                routes.get("/issues/263/expired", async || {
                    Redirect::to("/issues/263")
                        .with("message", "Your session expired, please try again.")
                });

                routes.get("/issues/285", async || {
                    scenario(285, "/issues/285/error", json!({}))
                });
                routes.get("/issues/285/error", async || -> laravel::Result<Modal> {
                    Err(laravel::Error::msg("The modal failed to load."))
                });

                routes.get("/issues/294", async || {
                    scenario(294, "/issues/294/modal", json!({}))
                });
                routes.get("/issues/294/modal", once_props);

                routes.get("/issues/298", async || {
                    scenario(298, "/issues/298/parent", json!({}))
                });
                routes.get("/issues/298/parent", async || nested("parent"));
                routes.get("/issues/298/child", async || nested("child"));

                routes.get("/issues/343", async || {
                    inertia::render("Issues/Scenario", props! {
                        issue => 343,
                        title => "Reloading the whole stack on close",
                        count => laravel::str::random(16),
                        links => [json!({ "label": "Open modal", "href": "/issues/343/parent", "testid": "open-modal" })],
                    })
                });
                routes.get("/issues/343/parent", async || {
                    modal("Issues/StepModal", props! {
                        name => "parent",
                        random => laravel::str::random(16),
                        next => "/issues/343/child",
                        nextOptions => ModalVisit::new().config(
                            ModalConfig::new()
                                .reload_on_close_all()
                                .reload_on_close_only(["random", "count"])
                                .close_on_reload_error([404]),
                        ),
                    }).base_url("/issues/343")
                });
                routes.get("/issues/343/child", async || {
                    modal("Issues/StepModal", props! { name => "child" }).base_url("/issues/343")
                });
            });
        })
}

fn main() -> ExitCode {
    configure().run()
}

#[cfg(test)]
mod tests;
