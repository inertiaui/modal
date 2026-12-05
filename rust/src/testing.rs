//! Assertions for tests of handlers that return a modal.

use laravel::testing::TestResponse;
use serde_json::Value;

use crate::Modal;

/// Assert that a test response is a modal, with its component and base URL.
///
/// ```
/// use inertiaui_modal::testing::AssertModal;
/// use laravel::testing::prelude::*;
///
/// # async fn test(app: Application) {
/// app.get("/users/1/edit")
///     .await
///     .assert_modal("Users/Edit")
///     .assert_modal_base_url("/users");
/// # }
/// ```
pub trait AssertModal {
    /// Assert that the response is an Inertia page marked as a modal, with the given component.
    ///
    /// # Panics
    ///
    /// Panics when the response isn't a modal, or when its component is another one.
    #[track_caller]
    fn assert_modal(&self, component: &str) -> &Self;

    /// Assert that the response is a modal with the given base URL. Pass `None` for a modal
    /// without one.
    ///
    /// # Panics
    ///
    /// Panics when the response isn't a modal, or when its base URL is another one.
    #[track_caller]
    fn assert_modal_base_url<'a>(&self, base_url: impl Into<Option<&'a str>>) -> &Self;
}

impl AssertModal for TestResponse {
    #[track_caller]
    fn assert_modal(&self, component: &str) -> &Self {
        let page = self.assert_inertia();
        let page = page.page();

        assert!(
            page.props.contains_key(Modal::PROP),
            "The response is not a modal."
        );
        assert_eq!(page.component, component, "Unexpected modal component.");

        self
    }

    #[track_caller]
    fn assert_modal_base_url<'a>(&self, base_url: impl Into<Option<&'a str>>) -> &Self {
        let page = self.assert_inertia();
        let Some(modal) = page.page().props.get(Modal::PROP) else {
            panic!("The response is not a modal.");
        };

        let expected = base_url.into().map_or(Value::Null, Value::from);
        assert_eq!(
            modal.get("baseUrl"),
            Some(&expected),
            "Unexpected modal base URL."
        );

        self
    }
}
