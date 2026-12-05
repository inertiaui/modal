<!DOCTYPE html>
{{-- Like app.blade.php, with Inertia's Blade components instead of its directives (#215) --}}
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        <title inertia>{{ config('app.name', 'Laravel') }}</title>

        <!-- Scripts -->
        @if(config('app.stack') === 'react')
            @viteReactRefresh
            @vite(['resources/js/app.jsx', "resources/js/Pages/{$page['component']}.jsx"])
        @else
            @vite(['resources/js/app.js', "resources/js/Pages/{$page['component']}.vue"])
        @endif

        <x-inertia::head />

        @if(app()->environment('testing'))
            <style>
                *[class*="duration-"] {
                    transition-duration: 0ms !important;
                }
            </style>
        @endif
    </head>

    <body class="font-sans antialiased dark:bg-gray-950 dark:text-white bg-gray-100">
        <p class="text-xs">
            {{ config('app.stack') === 'react' ? 'React stack' : 'Vue stack' }}
        </p>

        <x-inertia::app />
    </body>
</html>
