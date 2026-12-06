# Inertia Modal for Laravel Rust

This example serves the issue scenarios of the repository's demo app (`demo-app/routes/issues.php`) with Laravel Rust and the `inertiaui-modal` crate from `rust/`. It renders the demo app's Vue pages with the committed Vue bundle in `vue/dist`, and its `build.rs` compiles every Laravel Rust example in `docs/`.

## Run the example

From the repository root, with the workspace JavaScript dependencies installed, build the browser entry. Run `pnpm run build` first if you changed the Vue package.

```sh
node rust/examples/laravel/frontend/build.mjs
cd rust/examples/laravel
export APP_ENV=local APP_URL=http://127.0.0.1:8000
cargo run -- key:generate
cargo run -- serve --host 127.0.0.1 --port 8000
```

Generate the key once. Laravel stores it in the local `.env`. Open [the scenarios](http://127.0.0.1:8000/issues) and open their modals. Laravel serves the built JavaScript and CSS from `public/build/`.

## Run the tests

From this directory, run the HTTP tests and compile the docs examples. After building the frontend, include the static asset check as well:

```sh
cargo test
cargo test -- --include-ignored
```

The browser tests open the modals of each scenario in Chromium, as `demo-app/tests/Browser/IssuesTest.php` does against Laravel PHP. From the repository root, after building the frontend, run them with Playwright. It starts the example on port 8124:

```sh
pnpm exec playwright install chromium
pnpm exec playwright test -c rust/examples/laravel/browser
```
