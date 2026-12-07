use laravel::container::Registrar;
use laravel::foundation::ServiceProvider;

use crate::HandleModalRequests;

/// Registers Inertia Modal with the application: the [`HandleModalRequests`] middleware in the
/// `web` group.
///
/// ```
/// use inertiaui_modal::ModalServiceProvider;
/// use laravel::Application;
///
/// # fn configure() -> laravel::foundation::ApplicationBuilder {
/// Application::configure()
///     .with_providers(|providers| {
///         providers.add(ModalServiceProvider);
///     })
/// # }
/// ```
#[derive(Debug, Clone, Copy, Default)]
pub struct ModalServiceProvider;

impl ModalServiceProvider {
    /// The Inertia flash key that tells the frontend to close the top modal (`top`) or every modal
    /// (`all`).
    pub const FLASH_CLOSE: &str = "_inertiaui_modal_close";
}

impl ServiceProvider for ModalServiceProvider {
    fn register(&self, app: &mut Registrar) {
        app.middleware().web(|web| {
            web.append(HandleModalRequests);
        });
    }
}
