use http::header::{HeaderMap, HeaderValue, LOCATION, REFERER};
use laravel::http::{IntoResponse, Middleware, Next, Redirect, Request, Response};

use crate::Modal;
use crate::base_url::ModalRequest;

tokio::task_local! {
    static REQUEST: ModalRequest;
}

/// The header with which Inertia turns a redirect to a URL with a fragment into a `409`.
const INERTIA_REDIRECT: &str = "x-inertia-redirect";

/// Reads what a request tells about the page beneath the open modals, for [`modal`](crate::modal)
/// and for redirects back.
///
/// Requests made while modals are open carry the URL of the page beneath them. The middleware
/// uses it as the request's previous URL, so `Redirect::back()` and validation redirects return
/// to that page instead of to the modal URL in the address bar. A URL on another origin is
/// ignored.
///
/// The [`ModalServiceProvider`](crate::ModalServiceProvider) appends the middleware to the `web`
/// group. Providers run before the application's own `with_middleware` callback, so the
/// middleware runs after the session starts and before `HandleInertiaRequests`. An application
/// without the provider appends it at the same place itself:
///
/// ```
/// use inertiaui_modal::HandleModalRequests;
/// use laravel::http::MiddlewareGroup;
///
/// # fn configure(web: &mut MiddlewareGroup) {
/// web.append(HandleModalRequests);
/// # }
/// ```
#[derive(Debug, Clone, Copy, Default)]
pub struct HandleModalRequests;

impl Middleware for HandleModalRequests {
    async fn handle(&self, request: Request, next: Next) -> laravel::Result<Response> {
        let origin = request.origin();
        let path = request.path().to_owned();
        let mut request = request.into_http();

        let headers = request.headers();
        let referer = header(headers, REFERER.as_str());
        let modal = ModalRequest::new(
            &origin,
            &path,
            header(headers, Modal::HEADER_BASE_URL),
            referer.clone(),
            headers.contains_key("x-inertia"),
        );

        let previous = modal
            .referer()
            .filter(|previous| Some(*previous) != referer.as_deref())
            .map(str::to_owned);

        let back = previous.as_ref().map(|previous| {
            // `Redirect::back()` reads the Referer the request arrived with, so its redirects
            // are pointed at the page beneath the modals once the response is ready...
            let back = Redirect::back().into_response();
            let back = header(back.headers(), LOCATION.as_str()).unwrap_or_default();

            if let Ok(value) = HeaderValue::from_str(previous) {
                request.headers_mut().insert(REFERER, value);
            }

            back
        });

        let response = REQUEST
            .scope(modal, next.run(Request::from_http(request)))
            .await;

        Ok(match (back, previous) {
            (Some(back), Some(previous)) => redirect_back_to(response, &back, &previous),
            _ => response,
        })
    }
}

/// The base URL of the current request's modal, or `None` outside of [`HandleModalRequests`].
pub(crate) fn resolve(configured: Option<&str>) -> Option<Option<String>> {
    REQUEST.try_with(|request| request.resolve(configured)).ok()
}

fn header(headers: &HeaderMap, name: &str) -> Option<String> {
    headers
        .get(name)
        .and_then(|value| std::str::from_utf8(value.as_bytes()).ok())
        .map(str::to_owned)
}

/// Point a redirect back, which leads to the Referer the request arrived with, at the page
/// beneath the modals.
fn redirect_back_to(mut response: Response, back: &str, previous: &str) -> Response {
    let name = if response.status().is_redirection() {
        LOCATION.as_str()
    } else if response.status() == http::StatusCode::CONFLICT {
        INERTIA_REDIRECT
    } else {
        return response;
    };

    let location = header(response.headers(), name)
        .and_then(|location| rewrite(&location, back, previous))
        .and_then(|location| HeaderValue::from_str(&location).ok());

    if let Some(location) = location {
        response.headers_mut().insert(name, location);
    }

    response
}

/// Swap `back` at the start of `location` for `previous`, keeping the query string and fragment
/// that the redirect added, as `Redirect::back().with_query(..)` does.
fn rewrite(location: &str, back: &str, previous: &str) -> Option<String> {
    if back.is_empty() {
        return None;
    }

    let rest = location.strip_prefix(back)?;
    let separator = if previous.contains('?') { '&' } else { '?' };

    match rest.as_bytes().first() {
        None => Some(previous.to_owned()),
        Some(b'#') => Some(format!("{previous}{rest}")),
        Some(b'?' | b'&') => Some(format!("{previous}{separator}{}", &rest[1..])),
        Some(_) => None,
    }
}

#[cfg(test)]
mod tests {
    use super::rewrite;

    #[test]
    fn a_redirect_back_keeps_what_it_added() {
        let back = "http://localhost/users/1/edit";

        assert_eq!(
            rewrite(back, back, "http://localhost/users").as_deref(),
            Some("http://localhost/users")
        );
        assert_eq!(
            rewrite(
                &format!("{back}?tab=2"),
                back,
                "http://localhost/users?page=2"
            )
            .as_deref(),
            Some("http://localhost/users?page=2&tab=2")
        );
        assert_eq!(
            rewrite(&format!("{back}#roles"), back, "http://localhost/users").as_deref(),
            Some("http://localhost/users#roles")
        );
        assert_eq!(
            rewrite(
                "http://localhost/users/1/edit?a=1",
                "http://localhost/users/1/edit?a=1",
                "/x?y=1"
            )
            .as_deref(),
            Some("/x?y=1")
        );
        assert_eq!(
            rewrite(
                "http://localhost/users/1/edit?a=1&b=2",
                "http://localhost/users/1/edit?a=1",
                "http://localhost/users"
            )
            .as_deref(),
            Some("http://localhost/users?b=2")
        );
        assert_eq!(
            rewrite("http://localhost/users/1/editor", back, "/users"),
            None
        );
        assert_eq!(rewrite("http://localhost/elsewhere", back, "/users"), None);
    }
}
