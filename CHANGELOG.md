# Changelog

All notable changes to `inertiaui/modal` will be documented in this file.

## [Unreleased](https://github.com/inertiaui/modal/compare/3.2.0...4.x)

- Add Inertia Modal for Laravel Rust, the `inertiaui-modal` crate in `rust/`, in beta. Its `modal` function renders a page as a modal with a base URL, and its `HandleModalRequests` middleware points redirects back at the page beneath the open modals. It closes modals from the server with `close_modal` and `close_all_modals`, several at once with `close_modals`, and with a result for the opener with `close_modal_with`, `close_all_modals_with`, and `close_modals_with`. It also builds `ModalVisit` and `ModalConfig` options, and asserts modal responses with the `AssertModal` trait.
- Add Laravel Rust tabs to the 4.x docs, and a page that compares Laravel PHP and Laravel Rust.
- Add Inertia Modal for Laravel Go, the `github.com/inertiaui/modal/go` module in `go/`, in beta. Its `modal.Render` function renders a page as a modal with a base URL from the `modal.BaseRoute` or `modal.BaseURL` option, and its `modal.Middleware` points redirects back at the page beneath the open modals. It closes modals from the server with `modal.Close` and `modal.CloseAll`, several at once with `modal.CloseLevels`, and with a result for the opener with `modal.CloseWith`, `modal.CloseAllWith`, and `modal.CloseLevelsWith`. It also builds options with `modal.NewVisit` and `modal.NewConfig`, and asserts modal responses with the `modaltest` package.
- Add Laravel Go tabs to the 4.x docs, and move the comparison page to `/v4/laravel-php-rust-and-go`, which compares Laravel PHP, Laravel Rust, and Laravel Go.

## 3.1.2 - 2026-06-04

### What's Changed

* Configure dependabot to also target 2.x branch by @pascalbaljet in https://github.com/inertiaui/modal/pull/225
* [3.x] Remove build devDependencies from shipped packages by @pascalbaljet in https://github.com/inertiaui/modal/pull/236
* [3.x] Workflow hardening, dependabot cooldown, migrate to oxlint/oxfmt by @pascalbaljet in https://github.com/inertiaui/modal/pull/241
* Bump pnpm/action-setup from 4.3.0 to 6.0.8 in the github-actions group across 1 directory by @dependabot[bot] in https://github.com/inertiaui/modal/pull/242

**Full Changelog**: https://github.com/inertiaui/modal/compare/3.1.1...3.1.2

## 3.1.1 - 2026-05-18

### What's Changed

* Harden CI workflows, bump @inertiaui/vanilla to ^1.0.2 by @pascalbaljet in https://github.com/inertiaui/modal/pull/221

**Full Changelog**: https://github.com/inertiaui/modal/compare/3.1.0...3.1.1

## 3.1.0 - 2026-04-26

### What's Changed

* Bump @inertiaui/vanilla to ^1.0.0 by @pascalbaljet in https://github.com/inertiaui/modal/pull/217

**Full Changelog**: https://github.com/inertiaui/modal/compare/3.0.1...3.1.0

## 3.0.1 - 2026-03-31

### What's Changed

* [3.x] Fix re-render on closing non-navigate modals by @pascalbaljet in https://github.com/inertiaui/modal/pull/205
* [3.x] Fix `HeadlessModal` crash when modal URL is visited directly by @pascalbaljet in https://github.com/inertiaui/modal/pull/206

**Full Changelog**: https://github.com/inertiaui/modal/compare/3.0.0...3.0.1

## 2.0.2 - 2026-03-22

**Full Changelog**: https://github.com/inertiaui/modal/compare/2.0.1...2.0.2

## 2.0.1 - 2026-03-22

### What's Changed

* Bump actions/upload-artifact from 6 to 7 by @dependabot[bot] in https://github.com/inertiaui/modal/pull/190

**Full Changelog**: https://github.com/inertiaui/modal/compare/2.0.0...2.0.1

## 2.0.0 - 2026-03-22

### What's Changed

* Fix umd path in package.json by @pascalbaljet in https://github.com/inertiaui/modal/pull/174
* Bump dependencies by @pascalbaljet in https://github.com/inertiaui/modal/pull/175
* Fix request loop caused by resolved Base URL by @pascalbaljet in https://github.com/inertiaui/modal/pull/176
* Bump dependabot/fetch-metadata from 2.4.0 to 2.5.0 by @dependabot[bot] in https://github.com/inertiaui/modal/pull/185
* Bump actions/cache from 4 to 5 by @dependabot[bot] in https://github.com/inertiaui/modal/pull/181
* Bump actions/upload-artifact from 5 to 6 by @dependabot[bot] in https://github.com/inertiaui/modal/pull/182
* Laravel 13.x Compatibility by @laravel-shift in https://github.com/inertiaui/modal/pull/192
* v2 by @pascalbaljet in https://github.com/inertiaui/modal/pull/188

### New Contributors

* @laravel-shift made their first contribution in https://github.com/inertiaui/modal/pull/192

**Full Changelog**: https://github.com/inertiaui/modal/compare/v1.0.0-beta.5...2.0.0

## 0.21.1 - 2025-06-17

### What's Changed

* Bump dependabot/fetch-metadata from 2.3.0 to 2.4.0 by @dependabot in https://github.com/inertiaui/modal/pull/119
* Bump stefanzweifel/git-auto-commit-action from 5 to 6 by @dependabot in https://github.com/inertiaui/modal/pull/122
* Remove Pint conflict (see #120) by @pascalbaljet in https://github.com/inertiaui/modal/pull/123

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.21.0...0.21.1

## 0.21.0 - 2025-03-28

### What's Changed

* Support for deferred, lazy, and optional props by @pascalbaljet in https://github.com/inertiaui/modal/pull/110
* Support lazy props in Inertia v1 by @pascalbaljet in https://github.com/inertiaui/modal/pull/111

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.20.5...0.21.0

## 0.20.5 - 2025-03-28

### What's Changed

* Deferred props improvements: Added more tests + improvements for loading directly by @pascalbaljet in https://github.com/inertiaui/modal/pull/109

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.20.4...0.20.5

## 0.20.4 - 2025-03-27

### What's Changed

* Match baseRoute parameters with Laravel route parameters by @SuperDJ in https://github.com/inertiaui/modal/pull/98
* Fixes react programmatic usage example by @PedroAugustoRamalhoDuarte in https://github.com/inertiaui/modal/pull/108
* Undefined array key with deferred prop by @SuperDJ in https://github.com/inertiaui/modal/pull/89

### New Contributors

* @SuperDJ made their first contribution in https://github.com/inertiaui/modal/pull/98
* @PedroAugustoRamalhoDuarte made their first contribution in https://github.com/inertiaui/modal/pull/108

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.20.3...0.20.4

## 0.20.3 - 2025-03-27

### What's Changed

* Restore `VerifyCsrfToken` middleware

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.20.2...0.20.3

## 0.20.2 - 2025-03-27

### What's Changed

* Better middleware resolving by @pascalbaljet

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.20.1...0.20.2

## 0.20.1 - 2025-03-27

### What's Changed

* Improve middleware exclusion by @pascalbaljet in https://github.com/inertiaui/modal/pull/107

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.20.0...0.20.1

## 0.20.0 - 2025-03-26

### What's Changed

* Take `referer` header into account when resolving Base URL by @pascalbaljet in https://github.com/inertiaui/modal/pull/104
* Further improvement of modal prop filtering by @pascalbaljet in https://github.com/inertiaui/modal/pull/105
* Add support for `data` and `headers` when reloading modal props by @pascalbaljet in https://github.com/inertiaui/modal/pull/106

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.19.5...0.20.0

## 0.19.5 - 2025-03-26

### What's Changed

* Upgrade to Vite 6 by @pascalbaljet in https://github.com/inertiaui/modal/pull/102
* Filter modal props (fix for #101) by @pascalbaljet in https://github.com/inertiaui/modal/pull/103

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.19.4...0.19.5

## 0.19.4 - 2025-02-18

### What's Changed

* Bump dependabot/fetch-metadata from 2.2.0 to 2.3.0 by @dependabot in https://github.com/inertiaui/modal/pull/88
* Support for Laravel 12 by @pascalbaljet in https://github.com/inertiaui/modal/pull/95

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.19.3...0.19.4

## 0.19.3 - 2025-01-22

### What's Changed

* Improve visiting same url by @pascalbaljet in https://github.com/inertiaui/modal/pull/86

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.19.2...0.19.3

## 0.19.2 - 2025-01-22

### What's Changed

* Improve visiting a similar Modal URL by @pascalbaljet in https://github.com/inertiaui/modal/pull/85

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.19.1...0.19.2

## 0.19.1 - 2025-01-22

* [Call toArray() on modal props](https://github.com/inertiaui/modal/commit/b33b6ab1cbc3ab9bedf4a43d49766ebedad476eb)

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.19.0...0.19.1

## 0.19.0 - 2025-01-22

### What's Changed

* Revert #77 by @pascalbaljet in https://github.com/inertiaui/modal/pull/84

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.18.1...0.19.0

## 0.18.1 - 2025-01-19

### What's Changed

* Update docs by @yoeriboven in https://github.com/inertiaui/modal/pull/69
* Remove manual `Router` binding by @pascalbaljet in 9914962
* Remove `pointer-events*` classes by @pascalbaljet in 71d51d3

### New Contributors

* @yoeriboven made their first contribution in https://github.com/inertiaui/modal/pull/69

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.18.0...0.18.1

## 0.17.0 - 2025-01-08

### What's Changed

* Reduce dependencies by @pascalbaljet in https://github.com/inertiaui/modal/pull/77

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.16.0...0.17.0

## 0.16.0 - 2025-01-07

Revert #70

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.15.0...0.16.0

## 0.15.0 - 2025-01-07

### What's Changed

* Remove `radix-vue` dependency by @pascalbaljet in https://github.com/inertiaui/modal/pull/70

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.14.0...0.15.0

## 0.14.0 - 2024-12-17

### What's Changed

* Bump Inertia.js versions by @pascalbaljet in https://github.com/inertiaui/modal/pull/67

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.13.1...0.14.0

## 0.13.1 - 2024-11-20

### What's Changed

* Fix for referring local modal (see #53) by @pascalbaljet in https://github.com/inertiaui/modal/pull/57

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.13.0...0.13.1

## 0.13.0 - 2024-11-19

### What's Changed

* Custom app mounting by @pascalbaljet in https://github.com/inertiaui/modal/pull/56

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.12.1...0.13.0

## 0.12.1 - 2024-11-19

* Allow Inertia v2 as dev dependency (see #46)

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.12.0...0.12.1

## 0.12.0 - 2024-11-19

### What's Changed

* Prevent double cookie encryption (see #20) by @pascalbaljet in https://github.com/inertiaui/modal/pull/55

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.11.1...0.12.0

## 0.11.1 - 2024-11-06

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.11.0...0.11.1

## 0.11.0 - 2024-11-06

### What's Changed

* Improve GitHub build by @pascalbaljet in https://github.com/inertiaui/modal/pull/48

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.10.0...0.11.0

## 0.10.0 - 2024-11-06

### What's Changed

* Introduced `DuskModalMacros` for better testing by @pascalbaljet in https://github.com/inertiaui/modal/pull/47

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.9.1...0.10.0

## 0.9.1 - 2024-11-03

* Support callable in `ModalVisit::config()`

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.9.0...0.9.1

## 0.9.0 - 2024-11-03

* Introduced `ModalVisit` class

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.8.0...0.9.0

## 0.8.0 - 2024-11-02

* Added `ModalConfig` class

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.7.0...0.8.0

## 0.7.0 - 2024-10-31

### What's Changed

* Listen for events using `visitModal()` by @pascalbaljet in https://github.com/inertiaui/modal/pull/44

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.6.4...0.7.0

## 0.6.4 - 2024-10-31

Rerelease of v0.6.3

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.6.3...0.6.4

## 0.6.3 - 2024-10-31

### What's Changed

* Don't send the Base URL header on unrelated Axios requests by @pascalbaljet in https://github.com/inertiaui/modal/pull/43

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.6.2...0.6.3

## 0.6.2 - 2024-10-29

### What's Changed

* Update props when redirecting back to same modal by @pascalbaljet in https://github.com/inertiaui/modal/pull/39
* Fix `close-explicitly` in Vue + update tests (see #36) by @pascalbaljet in https://github.com/inertiaui/modal/pull/40

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.6.1...0.6.2

## 0.6.1 - 2024-10-28

* Fix `navigate` config option (as object) (see #35)
* Added `rtl` classes for slideover (see #34)

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.6.0...0.6.1

## 0.6.0 - 2024-10-28

### What's Changed

* Added `useModal()` helper + renamed some props by @pascalbaljet in https://github.com/inertiaui/modal/pull/29
* Sync React/Vue navigate hook by @pascalbaljet in https://github.com/inertiaui/modal/pull/33

### New Contributors

* @dependabot made their first contribution in https://github.com/inertiaui/modal/pull/30

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.5.4...0.6.0

## 0.5.4 - 2024-10-25

### What's Changed

* Session test by @pascalbaljet in https://github.com/inertiaui/modal/pull/26
* Nested modal redirect fix by @pascalbaljet in https://github.com/inertiaui/modal/pull/27

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.5.3...0.5.4

## 0.5.3 - 2024-10-25

### What's Changed

* Update basic-usage.md by @Froelund in https://github.com/inertiaui/modal/pull/10
* Fix for `navigate` option in `visitModal()` by @pascalbaljet in https://github.com/inertiaui/modal/pull/21

### New Contributors

* @Froelund made their first contribution in https://github.com/inertiaui/modal/pull/10

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.5.2...0.5.3

## 0.5.2 - 2024-10-23

* Support for callbacks before rerendering the base route / url

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.5.0...0.5.2

## 0.5.0 - 2024-10-23

### What's Changed

* Base Route / URL by @pascalbaljet in https://github.com/inertiaui/modal/pull/18

**Full Changelog**: https://github.com/inertiaui/modal/commits/0.5.0

## 0.3.0 - 2024-10-02

* Introduced `ModalRoot` component (breaking change!)
* Introduced `visitModal` method

## 0.2.0 - 2024-09-30

* Support for other HTTP methods and data in `ModalLink`
