# Inertia Modal for Laravel Rust

> [!WARNING]
> Inertia Modal for Laravel Rust is in beta, like Laravel Rust itself. Releases before 1.0 may include breaking changes.

Open any route of a Laravel Rust app in a modal or slideover, with the same Vue and React components as [Inertia Modal for Laravel PHP](https://github.com/inertiaui/modal). A handler returns `modal` instead of `inertia::render`, and a direct visit to the modal URL renders the modal on top of the page at its base URL.

**Read the [documentation](https://inertiaui.com/inertia-modal/docs/v4/installation) to install the crate and the frontend package.**

The crate is in beta, so the command names its version:

```sh
cargo add inertiaui-modal@0.1.0-beta.1
```

It requires Rust 1.99 or later and works with every `laravel-rust` 0.1 and 0.2 release, with its `inertia` feature. Register the `ModalServiceProvider`, which adds the `HandleModalRequests` middleware to the `web` group, then return a modal from a handler:

```rust
use inertiaui_modal::{Modal, modal};
use laravel::inertia::props;

pub async fn create() -> Modal {
    modal("Users/Create", props! { roles => ["Admin", "Editor"] })
        .base_url("/users")
}
```

To close the modal once a form succeeds, import the `CloseModal` trait and chain `close_modal` to the redirect:

```rust
use inertiaui_modal::CloseModal;
use laravel::http::Redirect;

pub async fn store() -> Redirect {
    // Create the user...

    Redirect::back().close_modal()
}
```

## Testing

The crate's tests run from this directory, and the example app in `examples/laravel` runs the docs examples and the browser tests:

```sh
cargo test
```

## License

The MIT License (MIT). Please see the [license file](https://github.com/inertiaui/modal/blob/main/LICENSE.md) for more information.
