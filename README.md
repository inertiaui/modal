# Inertia Modal

[![Tests](https://github.com/inertiaui/modal/actions/workflows/tests.yml/badge.svg)](https://github.com/inertiaui/modal/actions/workflows/tests.yml)
![GitHub Sponsors](https://img.shields.io/github/sponsors/pascalbaljet)

Inertia Modal is part of [Inertia UI](https://inertiaui.com), a suite of packages designed for Laravel, Inertia.js, and Tailwind CSS. With Inertia Modal, you can easily **open any route in a Modal or Slideover** without having to change anything about your existing routes or controllers.

You may find the documentation at [https://inertiaui.com/inertia-modal/docs/introduction](https://inertiaui.com/inertia-modal/docs/introduction) and a video demo at [https://www.youtube.com/watch?v=KAKOosmWV14](https://www.youtube.com/watch?v=KAKOosmWV14).

## Sponsor Us

[<img src="https://inertiaui.com/visit-card.jpg" />](https://inertiaui.com/inertia-table?utm_source=github&utm_campaign=inertia-modal)

❤️ We proudly support the community by developing Laravel packages and giving them away for free. If this package saves you time or if you're relying on it professionally, please consider [sponsoring the maintenance and development](https://github.com/sponsors/pascalbaljet) and check out our latest premium package: [Inertia Table](https://inertiaui.com/inertia-table?utm_source=github&utm_campaign=inertia-modal). Keeping track of issues and pull requests takes time, but we're happy to help!

## Features

- Supports React and Vue
- Zero backend configuration
- Modals and slideovers that look like the Laravel starter kits' dialogs and sheets
- Theme tokens for colors, radius, shadow, padding, and widths
- Base route and base URL support
- Direct visits to modal URLs, with the page beneath loaded under the modal
- Browser history for modals: Back closes the top modal and Forward reopens it
- Nested and stacked modals, or a modal that replaces the one beneath it
- Closing modals from the server after a form submission
- Before-close callbacks that may keep a modal open
- Local modals with prop passing
- Reloading, deferred, and load-when-visible props in modals
- Prefetching for faster modal loading
- Headless mode
- Server-side rendering support

## Requirements

Inertia Modal 4.x has the following requirements:

- PHP 8.3+
- Laravel 12 or Laravel 13
- Inertia Laravel 3.8+
- Tailwind CSS 4.3+
- **React**: React 19+ with `@inertiajs/react` 3.11+
- **Vue**: Vue 3.4+ with `@inertiajs/vue3` 3.11+

The package is designed and tested to work with Laravel and Inertia.js 3.11 or later. It may work with other backend frameworks, but there is no guarantee or support for such configurations.

## Upgrading

Inertia Modal 4.x is the only supported version, as older versions no longer receive bug fixes or security fixes. Please see [UPGRADING](UPGRADING.md) for the steps to upgrade from Inertia Modal 3.x.

## Changelog

Please see [CHANGELOG](CHANGELOG.md) for more information what has changed recently.

## Contributing

Please see [CONTRIBUTING](CONTRIBUTING.md) for details.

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

If you discover a security vulnerability within Inertia UI, please send an e-mail to Pascal Baljet via [pascal@protone.media](mailto:pascal@protone.media). All security vulnerabilities will be promptly addressed.

## Credits

- [Pascal Baljet](https://github.com/protonemedia)
