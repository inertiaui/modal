# AI-Assisted Coding

To help AI coding agents understand how Inertia Modal applications are built, you may use [Laravel Boost](https://laravel.com/ai/boost). The Composer package ships a Boost skill with guidance for opening routes in modals and slideovers, closing them after form submissions, base routes and URLs, nested and stacked modals, prop loading, event communication, confirm and alert dialogs, styling, headless mode, and tests.

Laravel Boost installs an MCP server, project guidelines, and optional agent skills into your application. It discovers the Inertia Modal skill in the installed Composer package through Boost's [third-party package skill](https://laravel.com/docs/13.x/boost#third-party-package-skills) convention.

Boost is optional, and your app doesn't need it at runtime. The skill only adds to the context your coding agent works with.

## Install Laravel Boost

Install Boost as a development dependency after installing `inertiaui/modal`, then select the agent integrations you use:

```bash
composer require laravel/boost --dev
php artisan boost:install
```

An application that already used Boost before it added Inertia Modal should refresh its generated resources and let Boost scan the installed packages again:

```bash
php artisan boost:update --discover
```

Boost saves the packages you select in the `packages` key of your `boost.json` file. Once `inertiaui/modal` is listed there, `php artisan boost:update --no-interaction` keeps the skill current without asking, such as in CI or another scripted setup.

Boost writes the agent files and MCP configuration for the tools you select, such as Cursor, Gemini CLI, GitHub Copilot, and PhpStorm. See the [Laravel Boost documentation](https://laravel.com/docs/13.x/boost) for the setup of each agent.

::: info NPM-only installs
The skill ships inside the Composer package. An app that installed only the frontend package with npm should install `inertiaui/modal` with Composer as well, to make the skill available to Boost.
:::
