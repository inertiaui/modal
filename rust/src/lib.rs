//! Inertia Modal for Laravel Rust: open any route of a Laravel Rust app in a modal or slideover,
//! with the same Vue and React components as Inertia Modal for Laravel PHP.
//!
//! Return [`modal`] from a handler instead of `inertia::render`. On a direct visit to the modal
//! URL, such as a refresh or a bookmark, the frontend renders the modal at once and loads the
//! page at its [base URL](Modal::base_url) beneath it:
//!
//! ```no_run
//! use inertiaui_modal::{Modal, modal};
//! use laravel::inertia::props;
//!
//! # mod users { pub async fn index() {} }
//! pub async fn create() -> Modal {
//!     modal("Users/Create", props! { roles => ["Admin", "Editor"] })
//!         .base_route(users::index, ())
//! }
//! ```
//!
//! The [`ModalServiceProvider`] adds the [`HandleModalRequests`] middleware to the `web` group,
//! which points `Redirect::back()` and validation redirects at the page beneath the open modals.
//! To close modals from the server, chain [`close_modal`](CloseModal::close_modal) to a redirect.
#![warn(missing_docs)]

mod base_url;
mod close;
mod config;
mod middleware;
mod modal;
mod provider;
pub mod testing;
mod visit;

pub use close::{
    CloseModal, close_all_modals, close_all_modals_with, close_modal, close_modal_with,
    close_modals, close_modals_with,
};
pub use config::{ModalConfig, ModalPosition, ModalRole, ModalScroll, ModalType};
pub use middleware::HandleModalRequests;
pub use modal::{Modal, modal};
pub use provider::ModalServiceProvider;
pub use visit::{ModalVisit, QueryStringArrayFormat};
