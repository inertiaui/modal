#!/bin/bash

# Only Inertia's router writes and reads the browser history. Calling pushState or
# replaceState corrupts the entries the router keeps, and history.state holds
# encrypted page data when history encryption is enabled. PHP files count too,
# as the browser tests run scripts in the page. The docs playground plays the
# browser for the example app in its iframe, so it may touch it.

cd "$(dirname "$0")"

if git grep --untracked -nE '\.(pushState|replaceState)|(^|[^[:alnum:]_$])history\.state([^[:alnum:]_$]|$)' -- \
    '*.js' '*.jsx' '*.mjs' '*.ts' '*.tsx' '*.vue' '*.php' \
    ':!*/dist/*' \
    ':!docs/playground/src/history.js'; then
    echo
    echo "Only Inertia's router may touch the browser history. Use router.visit(), router.replace(), or router.reload() instead."
    exit 1
fi
