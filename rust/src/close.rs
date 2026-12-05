use laravel::http::Redirect;
use laravel::inertia;
use serde::Serialize;
use serde_json::{Value, json};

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
    flash_close(Some(1), Value::Null)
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
    flash_close(None, Value::Null)
}

/// Close the given number of modals, counted from the top, as [`close_modal`] closes the top
/// one. A number larger than the stack closes every modal.
///
/// # Errors
///
/// Fails with a `500` on routes without Inertia's middleware, as `inertia::flash` does.
///
/// # Panics
///
/// Panics when `levels` is `0`, and outside of the application.
#[track_caller]
pub fn close_modals(levels: u32) -> laravel::Result<()> {
    flash_close(Some(levels), Value::Null)
}

/// Close the top modal with a result, which the code that opened it receives.
///
/// ```no_run
/// use laravel::http::Redirect;
/// use serde_json::json;
///
/// pub async fn store() -> laravel::Result<Redirect> {
///     // Create the role...
///
///     inertiaui_modal::close_modal_with(json!({ "id": 5, "name": "Editor" }))?;
///
///     Ok(Redirect::back())
/// }
/// ```
///
/// The result may be any value that serializes, such as a model. A result that serializes to
/// `null`, such as `None`, closes the modal without one.
///
/// # Errors
///
/// Fails with a `500` when the result doesn't serialize, and on routes without Inertia's
/// middleware, as `inertia::flash` does.
///
/// # Panics
///
/// Panics outside of the application.
#[track_caller]
pub fn close_modal_with(result: impl Serialize) -> laravel::Result<()> {
    close_modals_with(1, result)
}

/// Close every modal, and hand the result to the code that opened the bottom one.
///
/// # Errors
///
/// Fails with a `500` when the result doesn't serialize, and on routes without Inertia's
/// middleware, as `inertia::flash` does.
///
/// # Panics
///
/// Panics outside of the application.
#[track_caller]
pub fn close_all_modals_with(result: impl Serialize) -> laravel::Result<()> {
    flash_close(None, serde_json::to_value(result)?)
}

/// Close the given number of modals, counted from the top, and hand the result to the code that
/// opened the lowest of them. The modals above it close without a result.
///
/// # Errors
///
/// Fails with a `500` when the result doesn't serialize, and on routes without Inertia's
/// middleware, as `inertia::flash` does.
///
/// # Panics
///
/// Panics when `levels` is `0`, and outside of the application.
#[track_caller]
pub fn close_modals_with(levels: u32, result: impl Serialize) -> laravel::Result<()> {
    flash_close(Some(levels), serde_json::to_value(result)?)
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
/// Each method works like the function of the same name. Closing needs Inertia's middleware, so
/// these methods are for routes in the `web` group. On other routes, or when a result doesn't
/// serialize, the redirect closes nothing and logs a warning, as `Redirect::with` does without a
/// session.
pub trait CloseModal {
    /// Close the top modal once the redirect lands. A parent modal beneath it stays open.
    #[must_use]
    fn close_modal(self) -> Self;

    /// Close every modal once the redirect lands.
    #[must_use]
    fn close_all_modals(self) -> Self;

    /// Close the given number of modals, counted from the top, once the redirect lands.
    ///
    /// # Panics
    ///
    /// Panics when `levels` is `0`.
    #[must_use]
    fn close_modals(self, levels: u32) -> Self;

    /// Close the top modal with a result once the redirect lands.
    #[must_use]
    fn close_modal_with(self, result: impl Serialize) -> Self;

    /// Close every modal once the redirect lands, with a result for the bottom one.
    #[must_use]
    fn close_all_modals_with(self, result: impl Serialize) -> Self;

    /// Close the given number of modals once the redirect lands, with a result for the lowest
    /// of them.
    ///
    /// # Panics
    ///
    /// Panics when `levels` is `0`.
    #[must_use]
    fn close_modals_with(self, levels: u32, result: impl Serialize) -> Self;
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

    #[track_caller]
    fn close_modals(self, levels: u32) -> Self {
        warn_unless_closed(close_modals(levels));
        self
    }

    #[track_caller]
    fn close_modal_with(self, result: impl Serialize) -> Self {
        warn_unless_closed(close_modal_with(result));
        self
    }

    #[track_caller]
    fn close_all_modals_with(self, result: impl Serialize) -> Self {
        warn_unless_closed(close_all_modals_with(result));
        self
    }

    #[track_caller]
    fn close_modals_with(self, levels: u32, result: impl Serialize) -> Self {
        warn_unless_closed(close_modals_with(levels, result));
        self
    }
}

/// Flash the instruction to close the top modals, or every modal when `levels` is `None`, with
/// the result the lowest of them closes with. Without a result, closing one level or every modal
/// sends the plain `top` or `all`, as Laravel PHP does.
#[track_caller]
fn flash_close(levels: Option<u32>, result: Value) -> laravel::Result<()> {
    if let Some(levels) = levels {
        assert!(
            levels >= 1,
            "Closing modals needs at least one level, {levels} given."
        );
    }

    let instruction = match (levels, result) {
        (None, Value::Null) => json!("all"),
        (Some(1), Value::Null) => json!("top"),
        (None, result) => json!({ "all": true, "result": result }),
        (Some(levels), Value::Null) => json!({ "levels": levels }),
        (Some(levels), result) => json!({ "levels": levels, "result": result }),
    };

    inertia::flash(ModalServiceProvider::FLASH_CLOSE, instruction)
}

fn warn_unless_closed(result: laravel::Result<()>) {
    if let Err(error) = result {
        tracing::warn!(%error, "the redirect can't close the modals");
    }
}
