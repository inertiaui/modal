use laravel::http::{IntoResponse, Response};
use laravel::inertia::{self, IntoProps, Page};
use laravel::routing::RouteHandler;
use laravel::url::RouteParams;
use serde_json::json;

use crate::middleware;

/// Render a page component as a modal, with the same arguments as `inertia::render`.
///
/// The response is a regular Inertia page with an `_inertiaui_modal` prop, which tells the
/// frontend to open the page in a modal. On a direct visit, such as a refresh or a bookmark, the
/// frontend renders the modal at once and loads the page at the [base URL](Modal::base_url)
/// beneath it:
///
/// ```no_run
/// use inertiaui_modal::{Modal, modal};
/// use laravel::inertia::props;
///
/// pub async fn create() -> Modal {
///     modal("Users/Create", props! { roles => ["Admin", "Editor"] })
///         .base_url("/users")
/// }
/// ```
///
/// # Panics
///
/// Panics outside of the application, as `inertia::render` does.
#[track_caller]
pub fn modal(component: impl Into<String>, props: impl IntoProps) -> Modal {
    Modal {
        page: inertia::render(component, props),
        base_url: None,
        replace: false,
    }
}

/// A page rendered as a modal, returned from a handler by [`modal`].
///
/// The modal needs the [`HandleModalRequests`](crate::HandleModalRequests) middleware, which the
/// [`ModalServiceProvider`](crate::ModalServiceProvider) adds to the `web` group. On a route
/// without it, returning the modal fails the request with a `500`.
#[derive(Debug)]
#[must_use = "a modal does nothing unless it is returned"]
pub struct Modal {
    page: Page,
    base_url: Option<laravel::Result<String>>,
    replace: bool,
}

impl Modal {
    /// The header the frontend sends with the ID of the modal it is opening.
    pub const HEADER_MODAL: &str = "X-InertiaUI-Modal";

    /// The header the frontend sends with the URL of the page beneath the open modals.
    pub const HEADER_BASE_URL: &str = "X-InertiaUI-Modal-Base-Url";

    /// The prop that tells the frontend the page is a modal.
    pub const PROP: &str = "_inertiaui_modal";

    /// Set the URL of the page to render beneath the modal on a direct visit.
    ///
    /// A modal opened from a page stays on top of that page. The base URL only counts when
    /// neither the open modals nor an Inertia visit tell which page the modal opened from. A URL
    /// on the application's origin becomes a path, and a URL on another origin stays as it is.
    pub fn base_url(mut self, url: impl Into<String>) -> Self {
        self.base_url = Some(Ok(url.into()));
        self
    }

    /// Set the URL of the page to render beneath the modal on a direct visit, using the route of
    /// a handler, with parameters as `route!` takes them.
    ///
    /// ```no_run
    /// use inertiaui_modal::{Modal, modal};
    ///
    /// # mod users { pub async fn show() {} }
    /// pub async fn edit() -> Modal {
    ///     modal("Users/Edit", ())
    ///         .base_route(users::show, 1)
    /// }
    /// ```
    ///
    /// When the URL can't be built, such as when the handler handles no route or a parameter is
    /// missing, the response is that error instead, as with `Redirect::route`.
    ///
    /// # Panics
    ///
    /// Panics outside of the application.
    #[track_caller]
    pub fn base_route<H, T>(mut self, handler: H, parameters: impl RouteParams) -> Self
    where
        H: RouteHandler<T>,
    {
        self.base_url = Some(laravel::url::route(handler, parameters));
        self
    }

    /// Replace the modal it is opened from, instead of stacking on top of it.
    pub const fn replace(mut self, replace: bool) -> Self {
        self.replace = replace;
        self
    }
}

impl IntoResponse for Modal {
    fn into_response(self) -> Response {
        let configured = match self.base_url.transpose() {
            Ok(configured) => configured,
            Err(error) => return error.into_response(),
        };

        let Some(base_url) = middleware::resolve(configured.as_deref()) else {
            return laravel::Error::msg(
                "`inertiaui_modal::modal()` needs the `HandleModalRequests` middleware: register the `inertiaui_modal::ModalServiceProvider`, which adds it to the `web` group",
            )
            .into_response();
        };

        self.page
            .with(
                Self::PROP,
                json!({
                    "baseUrl": base_url,
                    "replace": self.replace,
                }),
            )
            .into_response()
    }
}
