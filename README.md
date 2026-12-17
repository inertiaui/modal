# Inertia Modal

[![Tests](https://github.com/inertiaui/modal/actions/workflows/tests.yml/badge.svg)](https://github.com/inertiaui/modal/actions/workflows/tests.yml)
![GitHub Sponsors](https://img.shields.io/github/sponsors/pascalbaljet)

Inertia Modal is part of [Inertia UI](https://inertiaui.com), a suite of packages designed for Laravel, Inertia.js, and Tailwind CSS. With Inertia Modal, your controllers render modals and slideovers the way they render pages. A form in a modal submits with Inertia's `useForm`, shows its validation errors in the modal, and closes the modal once the controller redirects with `closeModal()`. Modals stack on top of each other, and a modal may get its own URL, so the Back button closes it and a direct visit opens it over the page beneath.

Inertia Modal works with Laravel PHP, [Laravel Rust](rust/README.md), and [Laravel Go](go/README.md), and all three use the same Vue and React components. The Laravel Rust crate and the Laravel Go module are in beta.

You may find the documentation at [https://inertiaui.com/inertia-modal/docs/introduction](https://inertiaui.com/inertia-modal/docs/introduction).

## Sponsor Us

[<img src="https://inertiaui.com/visit-card.jpg" />](https://inertiaui.com/inertia-table?utm_source=github&utm_campaign=inertia-modal)

❤️ We proudly support the community by developing Laravel packages and giving them away for free. Please consider [sponsoring the maintenance and development](https://github.com/sponsors/pascalbaljet) when this package saves you time or you rely on it professionally, and check out our premium packages: [Inertia Table](https://inertiaui.com/inertia-table?utm_source=github&utm_campaign=inertia-modal) and [Inertia Forms](https://inertiaui.com/inertia-forms?utm_source=github&utm_campaign=inertia-modal). Keeping track of issues and pull requests takes time, but we're happy to help!

## Features

- Components for Vue and React
- Support for Laravel PHP, Laravel Rust, and Laravel Go
- Zero backend configuration on Laravel PHP, one service provider on Laravel Rust, and one package on Laravel Go
- Modals and slideovers that look like the Dialog and Sheet of the Laravel starter kits
- Direct visits to modal URLs, with the page beneath loaded under the modal
- Browser history for modals: Back closes the top modal and Forward reopens it
- Nested and stacked modals, or a modal that replaces the one beneath it
- Stack styles for the modals beneath the top one: cascade, dim, hide, or blur
- Closing modals from the server after a form submission, and results for the code that opened them
- Before-close callbacks and guards for unsaved changes that may keep a modal open
- Confirm and alert dialogs in the look of your modals
- Local modals with props from the code that opens them
- Reloading, polling, deferred, load-when-visible, and infinite scroll props in modals
- Prefetching and instant modals for faster modal loading
- Headless mode
- Native HTML dialog, with a non-blocking mode
- Bottom sheets and swipe to close on touch screens
- Theme tokens for colors, radius, shadow, padding, and widths
- Server-side rendering support
- Assertions for modal responses in your tests
- TypeScript type definitions

## Requirements

Inertia Modal 4.x requires Inertia.js 3.11 or later with Vue, or 3.12 or later with React. On Laravel PHP, it requires:

- PHP 8.3+
- Laravel 12 or Laravel 13
- Inertia Laravel 3.8+

On Laravel Rust, it requires:

- Rust 1.99+
- Laravel Rust 0.1, 0.2, 0.3, or 0.4, with its `inertia` feature

On Laravel Go, it requires:

- Go 1.27+
- Laravel Go 0.1 or 0.2

The Vue and React packages require Tailwind CSS 4.3 or later, and the Inertia adapter of their framework:

- **React**: React 19+ with `@inertiajs/react` 3.12+
- **Vue**: Vue 3.5+ with `@inertiajs/vue3` 3.11+

## Upgrading

Inertia Modal 4.x is the only supported version, as older versions no longer receive bug fixes or security fixes. Please see [UPGRADING](UPGRADING.md) for the steps to upgrade from Inertia Modal 3.x.

## Changelog

Please see [CHANGELOG](CHANGELOG.md) for more information on what has changed recently.

## Contributing

The monorepo holds the Laravel PHP package in `php/`, the [Laravel Rust crate](rust/README.md) in `rust/`, and the [Laravel Go module](go/README.md) in `go/`. The Vue and React components live in `vue/` and `react/`, and the code they share lives in `common/`. The documentation lives in `docs/`, and the PHP demo app, which runs the browser tests, lives in `demo-app/`.

The built `vue/dist` and `react/dist` folders are committed, as the Composer package ships the frontend packages. An app may link them from `vendor/inertiaui/modal` without building the source. Rebuild them with `pnpm run build` and commit them with the source changes. The same packages are also published to npm.

### Development

The `install-dev.sh` script installs the JavaScript dependencies, then sets up the demo app with a seeded SQLite database:

```bash
./install-dev.sh
```

Next, run the watchers you need from the repository root, and serve the demo app from `demo-app/` with `php artisan serve`. The `APP_STACK` variable in `demo-app/.env` decides whether the demo app runs on Vue or React:

```bash
pnpm dev:vue    # Watch and rebuild the Vue package
pnpm dev:react  # Watch and rebuild the React package
pnpm dev:demo   # Demo app Vite server
pnpm docs:dev   # Documentation
```

To work on [`@inertiaui/vanilla`](https://github.com/inertiaui/vanilla) at the same time, clone it next to this repository and run `./switch-vanilla-local.sh`. The `./switch-vanilla-npm.sh` script switches back to the npm release.

### Quality Checks

Run the PHP and JavaScript checks from the repository root. The `analyse` script only reports, while the others fix what they find:

```bash
composer analyse         # PHPStan
composer refactor        # Rector
composer format          # Laravel Pint and PHP CS Fixer
pnpm run lint            # Oxlint
pnpm run format          # Oxfmt
composer all             # All of the above
pnpm test                # Vitest for common/, vue/, and react/
pnpm run test:playground # The docs playground server against Laravel's pages
```

The Laravel Rust crate and the Laravel Go module have their own tests. See the [Rust](rust/README.md#testing) and [Go](go/README.md#testing) READMEs for those.

### Browser Tests

The demo app runs Pest browser tests against the built assets of the stack in `APP_STACK`. Build the packages and the demo assets first, and install Chromium once:

```bash
pnpm run build
pnpm --filter demo-app run build
cd demo-app
pnpm exec playwright install chromium
./vendor/bin/pest
```

### Releasing

Run the Release workflow from the Actions tab, or with the GitHub CLI:

```bash
gh workflow run release.yml --ref 4.x -f version=4.0.1
```

The workflow checks that every CI run on the latest `4.x` commit passed. It then bumps the Vue and React package versions, builds them, commits the versions and builds, pushes a tag, and creates a GitHub release with notes generated from the merged pull requests. Notes in `.github/release-notes/<version>.md` go above the generated notes. The workflow also starts the Publish to NPM workflow and adds the release notes to `CHANGELOG.md`, and Packagist picks up the tag. A version with a suffix, such as `4.1.0-beta1`, becomes a prerelease and leaves the changelog alone.

To release the Laravel Rust crate or the Laravel Go module, pass `crate_version` or `module_version`, on its own or together with `version`. The crate version must match `rust/Cargo.toml`, and the module version must match the install command in `go/README.md`. The workflow publishes the crate to crates.io and tags it `rust-v<version>`, and it tags the module `go/v<version>`. Neither gets a GitHub release.

## Other Laravel packages

- [`Inertia Table`](https://inertiaui.com/inertia-table?utm_source=github&utm_campaign=laravel-splade): The Ultimate Table for Inertia.js with built-in Query Builder.
- [`Laravel Blade On Demand`](https://github.com/protonemedia/laravel-blade-on-demand): Laravel package to compile Blade templates in memory.
- [`Laravel Cross Eloquent Search`](https://github.com/protonemedia/laravel-cross-eloquent-search): Laravel package to search through multiple Eloquent models.
- [`Laravel Eloquent Scope as Select`](https://github.com/protonemedia/laravel-eloquent-scope-as-select): Stop duplicating your Eloquent query scopes and constraints in PHP. This package lets you re-use your query scopes and constraints by adding them as a subquery.
- [`Laravel Eloquent Where Not`](https://github.com/protonemedia/laravel-eloquent-where-not): This Laravel package allows you to flip/invert an Eloquent scope, or really any query constraint.
- [`Laravel MinIO Testing Tools`](https://github.com/protonemedia/laravel-minio-testing-tools): This package provides a trait to run your tests against a MinIO S3 server.
- [`Laravel Mixins`](https://github.com/protonemedia/laravel-mixins): A collection of Laravel goodies.
- [`Laravel Paddle`](https://github.com/protonemedia/laravel-paddle): Paddle.com API integration for Laravel with support for webhooks/events.
- [`Laravel Verify New Email`](https://github.com/protonemedia/laravel-verify-new-email): This package adds support for verifying new email addresses: when a user updates its email address, it won't replace the old one until the new one is verified.
- [`Laravel XSS Protection Middleware`](https://github.com/protonemedia/laravel-xss-protection): Laravel Middleware to protect your app against Cross-site scripting (XSS). It sanitizes request input by utilising the Laravel Security package, and it can sanatize Blade echo statements as well.

## Security Vulnerabilities

Please send an e-mail to Pascal Baljet via [pascal@protone.media](mailto:pascal@protone.media) when you discover a security vulnerability within Inertia UI. All security vulnerabilities will be promptly addressed.

## Credits

- [Pascal Baljet](https://github.com/protonemedia)

## License

The MIT License (MIT). Please see [License File](LICENSE.md) for more information.
