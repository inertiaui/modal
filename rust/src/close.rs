use laravel::http::Redirect;
use laravel::inertia;

use crate::ModalServiceProvider;

/// Close the top modal once the next Inertia page reaches the browser, such as the page a
/// redirect leads to. A parent modal beneath it stays open.
///
/// ```no_run
/// use laravel::http::Redirect;
///
/// pub async fn store() -> laravel::Result<Redirect> {
///     // Create the role...
///
///     inertiaui_modal::close_modal()?;
///
///     Ok(Redirect::back())
/// }
/// ```
///
/// The instruction travels as Inertia flash data, so it works from any code that runs during
/// the request, such as an action that doesn't build the response.
///
/// # Errors
///
/// Fails with a `500` on routes without Inertia's middleware, as `inertia::flash` does.
///
/// # Panics
///
/// Panics outside of the application.
#[track_caller]
pub fn close_modal() -> laravel::Result<()> {
    inertia::flash(ModalServiceProvider::FLASH_CLOSE, "top")
}

/// Close every modal once the next Inertia page reaches the browser, as [`close_modal`] closes
/// the top one.
///
/// # Errors
///
/// Fails with a `500` on routes without Inertia's middleware, as `inertia::flash` does.
///
/// # Panics
///
/// Panics outside of the application.
#[track_caller]
pub fn close_all_modals() -> laravel::Result<()> {
    inertia::flash(ModalServiceProvider::FLASH_CLOSE, "all")
}

/// Close modals along with a redirect, such as `Redirect::back().close_modal()`.
///
/// ```no_run
/// use inertiaui_modal::CloseModal;
/// use laravel::http::Redirect;
///
/// pub async fn store() -> Redirect {
///     // Create the role...
///
///     Redirect::back().with("message", "Role created").close_modal()
/// }
/// ```
///
/// Closing needs Inertia's middleware, so these methods are for routes in the `web` group. On
/// other routes, the redirect closes nothing and logs a warning, as `Redirect::with` does without
/// a session.
pub trait CloseModal {
    /// Close the top modal once the redirect lands. A parent modal beneath it stays open.
    #[must_use]
    fn close_modal(self) -> Self;

    /// Close every modal once the redirect lands.
    #[must_use]
    fn close_all_modals(self) -> Self;
}

impl CloseModal for Redirect {
    #[track_caller]
    fn close_modal(self) -> Self {
        warn_unless_closed(close_modal());
        self
    }

    #[track_caller]
    fn close_all_modals(self) -> Self {
        warn_unless_closed(close_all_modals());
        self
    }
}

fn warn_unless_closed(result: laravel::Result<()>) {
    if let Err(error) = result {
        tracing::warn!(%error, "the redirect can't close the modals");
    }
}
