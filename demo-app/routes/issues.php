<?php

use App\Models\User;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Sleep;
use Illuminate\Support\Str;
use Inertia\Inertia;

/*
 * Scenarios for the issues and pull requests reported against Inertia Modal.
 * The /issues page lists them, and tests/Browser/IssuesTest.php covers them.
 */

$scenarios = [
    ['issue' => 156, 'title' => 'InfiniteScroll in a modal', 'href' => '/issues/156'],
    ['issue' => 184, 'title' => 'A server modal replaces the one it opened from', 'href' => '/issues/184'],
    ['issue' => 187, 'title' => 'Using the page while a non-blocking modal is open', 'href' => '/issues/187'],
    ['issue' => 189, 'title' => 'Rendering a modal into another element', 'href' => '/issues/189'],
    ['issue' => 195, 'title' => 'Nested modals with navigate update the URL and the history', 'href' => '/issues/195'],
    ['issue' => 203, 'title' => 'The close button and useModal() of a local modal (#212)', 'href' => '/issues/212'],
    ['issue' => 209, 'title' => 'Ctrl+click opens a ModalLink in a new tab', 'href' => '/issues/209'],
    ['issue' => 213, 'title' => 'A popover inside a modal', 'href' => '/issues/213'],
    ['issue' => 215, 'title' => 'Visiting a modal URL directly', 'href' => '/issues/215/modal'],
    ['issue' => 228, 'title' => 'Closing a modal from the server after a form submission', 'href' => '/issues/228'],
    ['issue' => 263, 'title' => 'A modal request that redirects to a page', 'href' => '/issues/263'],
    ['issue' => 267, 'title' => 'Keeping a modal open with a before-close callback', 'href' => '/issues/267'],
    ['issue' => 285, 'title' => 'A failed modal request shows the error dialog', 'href' => '/issues/285'],
    ['issue' => 290, 'title' => 'Reopening a local modal while it closes', 'href' => '/issues/290'],
    ['issue' => 293, 'title' => 'An autofocus field inside a modal', 'href' => '/issues/293'],
    ['issue' => 294, 'title' => 'Once props aren\'t sent again when a modal reloads', 'href' => '/issues/294'],
    ['issue' => 297, 'title' => 'A local modal in a persistent layout closes on navigation', 'href' => '/issues/297'],
    ['issue' => 298, 'title' => 'Reloading the top of nested modals', 'href' => '/issues/298'],
    ['issue' => 299, 'title' => 'A page that fails to render', 'href' => '/issues/299'],
    ['issue' => 304, 'title' => 'Deferred props of the page beneath a navigate modal', 'href' => '/issues/304'],
    ['issue' => 308, 'title' => 'Closing a navigate modal, also with encrypted history', 'href' => '/issues/308'],
    ['issue' => 309, 'title' => 'Deferred props of a modal after a reload or a save', 'href' => '/issues/309'],
    ['issue' => 311, 'title' => 'A form that redirects to a modal over its own page', 'href' => '/issues/311'],
    ['issue' => 313, 'title' => 'Back and Forward between navigate modals, also with encrypted history', 'href' => '/issues/313'],
    ['issue' => 317, 'title' => 'A slow modal request while Inertia\'s progress bar is off', 'href' => '/issues/317'],
    ['issue' => 320, 'title' => 'A kept local modal opened again with other options', 'href' => '/issues/320'],
    ['issue' => 329, 'title' => 'Reloading the page beneath from the close event of a modal', 'href' => '/issues/329'],
    ['issue' => 333, 'title' => 'Opening a modal after a deploy changed the asset version', 'href' => '/issues/333'],
];

/**
 * A page with links that open the modals of a scenario, under the title of its issue in the list.
 *
 * @param  array<int, array{label: string, href: string, testid: string, attrs?: array<string, mixed>}>  $links
 * @param  array<string, mixed>  $props
 */
$scenario = fn (int $issue, array $links, array $props = []) => Inertia::render('Issues/Scenario', [
    'issue' => $issue,
    'title' => collect($scenarios)->firstWhere('issue', $issue)['title'],
    'links' => $links,
    ...$props,
]);

$link = fn (string $href, array $attrs = [], string $label = 'Open modal', string $testid = 'open-modal') => [
    'label' => $label,
    'href' => $href,
    'testid' => $testid,
    'attrs' => (object) $attrs,
];

Route::prefix('issues')->group(function () use ($scenarios, $scenario, $link) {
    Route::get('/', fn () => Inertia::render('Issues/Index', ['scenarios' => $scenarios]));

    // A modal without a base route, for the scenarios about how a modal opens
    Route::get('modal', fn () => Inertia::modal('Issues/StepModal', ['name' => 'simple']));

    Route::get('156', fn () => $scenario(156, [$link('/issues/156/modal')]));
    Route::get('156/modal', fn () => Inertia::modal('Issues/InfiniteScrollModal', [
        'users' => Inertia::scroll(fn () => User::query()->orderBy('id')->paginate(4)),
    ])->baseUrl('/issues/156'));

    Route::get('184', fn () => $scenario(184, [$link('/issues/184/1')]));
    Route::get('184/{step}', fn (int $step) => Inertia::modal('Issues/StepModal', [
        'name' => "step-{$step}",
        'next' => $step < 3 ? '/issues/184/'.($step + 1) : null,
    ])->replace($step > 1)->baseUrl('/issues/184'))->whereNumber('step');

    Route::get('187', fn () => $scenario(187, [$link('/issues/modal', ['blocking' => false])]));

    Route::get('189', fn () => $scenario(189, [$link('/issues/modal', ['portal' => '#scenario-portal'])]));

    Route::get('195', fn () => $scenario(195, [$link('/issues/195/1', ['navigate' => true])]));
    Route::get('195/{step}', fn (int $step) => Inertia::modal('Issues/StepModal', [
        'name' => "step-{$step}",
        'next' => $step < 2 ? '/issues/195/'.($step + 1) : null,
        'navigate' => true,
    ])->baseUrl('/issues/195'))->whereNumber('step');

    Route::get('209', fn () => $scenario(209, [$link('/issues/modal')]));

    Route::get('212', fn () => Inertia::render('Issues/LocalUseModal'));

    Route::get('213', fn () => $scenario(213, [$link('/issues/213/modal')]));
    Route::get('213/modal', fn () => Inertia::modal('Issues/PopoverModal')->baseUrl('/issues/213'));

    Route::get('215', fn () => $scenario(215, [$link('/issues/215/modal', ['navigate' => true])]));
    Route::get('215/modal', function () {
        // The root view of the report renders the page with Inertia's Blade components
        Inertia::setRootView('app-component');

        return Inertia::modal('Issues/StepModal', ['name' => 'direct'])->baseUrl('/issues/215');
    });

    Route::get('228', fn () => $scenario(228, [$link('/issues/228/create')]));
    Route::get('228/create', fn () => Inertia::modal('Issues/ServerCloseModal')->baseUrl('/issues/228'));
    Route::post('228', function () {
        $data = request()->validate(['name' => 'required|min:3']);

        return back()->with('message', "Created {$data['name']}")->closeModal();
    });

    Route::get('263', fn () => $scenario(263, [$link('/issues/263/expired')]));
    Route::get('263/expired', fn () => redirect('/issues/263')
        ->with('message', 'Your session expired, please try again.'));

    Route::get('267', fn () => $scenario(267, [$link('/issues/267/modal')]));
    Route::get('267/modal', fn () => Inertia::modal('Issues/BeforeCloseModal')->baseUrl('/issues/267'));

    Route::get('285', fn () => $scenario(285, [$link('/issues/285/error')]));
    Route::get('285/error', fn () => throw new RuntimeException('The modal failed to load.'));

    Route::get('290', fn () => Inertia::render('Issues/ReopenWhileClosing'));

    Route::get('293', fn () => $scenario(293, [$link('/issues/293/modal')]));
    Route::get('293/modal', fn () => Inertia::modal('Issues/AutofocusModal')->baseUrl('/issues/293'));

    Route::get('294', fn () => $scenario(294, [$link('/issues/294/modal')]));
    Route::get('294/modal', fn () => Inertia::modal('Issues/StepModal', [
        'name' => 'once',
        'random' => Str::random(),
        'token' => Inertia::once(fn () => Str::random()),
    ])->baseUrl('/issues/294'));

    Route::get('297', fn () => Inertia::render('Issues/PersistentLayoutFirst'));
    Route::get('297/second', fn () => Inertia::render('Issues/PersistentLayoutSecond'));

    Route::get('299', fn () => Inertia::render('Issues/BrokenPage'));

    // The deferred prop is still loading when the modal opens or its form fails validation
    Route::get('304', fn () => $scenario(304, [$link('/issues/304/create', ['navigate' => true])], [
        'count' => Inertia::defer(function () {
            Sleep::for(1)->seconds();

            return 'Count loaded from /'.request()->path();
        }),
    ]));
    Route::get('304/create', fn () => Inertia::modal('Issues/ServerCloseModal', ['action' => '/issues/304'])->baseUrl('/issues/304'));
    Route::post('304', function () {
        request()->validate(['name' => 'required|min:3']);

        return back()->closeModal();
    });

    // The form of the navigate modal redirects to another page, or to the page beneath with a query string
    Route::get('308', fn () => $scenario(308, [
        $link('/issues/308/elsewhere', ['navigate' => true]),
        $link('/issues/308/query', ['navigate' => true], 'Open modal that saves with a query string', 'open-query-modal'),
    ]));
    Route::get('308/{target}', fn (string $target) => Inertia::modal('Issues/ServerCloseModal', ['action' => "/issues/308/{$target}"])->baseUrl('/issues/308'))
        ->whereIn('target', ['elsewhere', 'query']);
    Route::post('308/{target}', function (string $target) {
        request()->validate(['name' => 'required|min:3']);

        return redirect($target === 'query' ? '/issues/308?saved=1' : '/issues')->closeModal();
    })->whereIn('target', ['elsewhere', 'query']);

    // The modal reloads, or its form saves and redirects back to the modal, while it has a deferred prop
    Route::get('309', fn () => $scenario(309, [
        $link('/issues/309/edit'),
        $link('/issues/309/edit', ['navigate' => true], 'Open navigate modal', 'open-navigate-modal'),
    ]));
    Route::get('309/edit', fn () => Inertia::modal('Issues/DeferredFormModal', [
        'roles' => Inertia::defer(function () {
            Sleep::for(300)->milliseconds();

            return 'Roles loaded '.Str::random();
        }),
        'saved' => session('saved'),
    ])->baseUrl('/issues/309'));
    Route::post('309/edit', function () {
        $validator = validator(request()->all(), ['name' => 'required|min:3']);

        if ($validator->fails()) {
            return redirect('/issues/309/edit')->withErrors($validator);
        }

        return redirect('/issues/309/edit')->with('saved', request('name'));
    });

    // A form on the page, or in a navigate modal over it, redirects to a modal route over that page
    Route::get('311', fn () => $scenario(311, [$link('/issues/311/find', ['navigate' => true])], [
        'post' => '/issues/311',
        'count' => Inertia::defer(fn () => 'Count loaded '.Str::random()),
    ]));
    Route::post('311', fn () => redirect('/issues/311/two-factor'));
    Route::get('311/find', fn () => Inertia::modal('Issues/ServerCloseModal', ['action' => '/issues/311/find'])->baseUrl('/issues/311'));
    Route::post('311/find', fn () => redirect('/issues/311/two-factor'));
    Route::get('311/two-factor', fn () => Inertia::modal('Issues/StepModal', ['name' => 'two-factor', 'random' => Str::random()])->baseUrl('/issues/311'));

    // Back and Forward between two stacked navigate modals and the page beneath them
    Route::get('313', fn () => $scenario(313, [$link('/issues/313/1', ['navigate' => true])]));
    Route::get('313/{step}', fn (int $step) => Inertia::modal('Issues/StepModal', [
        'name' => "step-{$step}",
        'next' => $step < 2 ? '/issues/313/'.($step + 1) : null,
        'navigate' => true,
    ])->baseUrl('/issues/313'))->whereNumber('step');

    Route::get('320', fn () => Inertia::render('Issues/KeptModalOptions'));

    // The page turns off Inertia's progress bar when it loads, and the modal takes longer than the progress delay
    Route::get('317', fn () => $scenario(317, [$link('/issues/317/modal')]));
    Route::get('317/modal', function () {
        Sleep::for(600)->milliseconds();

        return Inertia::modal('Issues/StepModal', ['name' => 'slow'])->baseUrl('/issues/317');
    });

    // The modal reloads the page beneath from its close event, before the browser went back over the entry of a navigate modal
    Route::get('329', fn () => $scenario(329, [
        $link('/issues/329/modal'),
        $link('/issues/329/modal', ['navigate' => true], 'Open navigate modal', 'open-navigate-modal'),
        $link('/issues/329/line', ['reloadOnClose' => true], 'Open modal that reloads the page', 'open-reload-on-close'),
        $link('/issues/329/line?navigate', ['reloadOnClose' => true, 'navigate' => true], 'Open navigate modal that reloads the page', 'open-navigate-reload-on-close'),
        $link('/issues/329/line?only', ['reloadOnClose' => ['only' => ['count']]], 'Open modal that reloads the count', 'open-reload-only'),
        $link('/issues/329/invoice', [], 'Open invoice', 'open-invoice'),
    ], ['count' => 'Loaded '.Str::random(), 'stamp' => 'Stamped '.Str::random()]));
    Route::get('329/modal', fn () => Inertia::modal('Issues/ReloadPageModal')->baseUrl('/issues/329'));
    Route::get('329/invoice', fn () => Inertia::modal('Issues/ReloadOnCloseModal', [
        'name' => 'invoice',
        'count' => 'Loaded '.Str::random(),
        'line' => '/issues/329/line',
    ])->baseUrl('/issues/329'));
    Route::get('329/line', fn () => Inertia::modal('Issues/ReloadOnCloseModal', [
        'name' => 'line',
        'count' => 'Loaded '.Str::random(),
    ])->baseUrl('/issues/329'));

    // The asset version changes between loading the page and opening a modal, so the modal loads with a full page visit.
    // Its base URL leads elsewhere, like a base route that only fits a direct visit.
    Route::get('333', fn () => $scenario(333, [
        $link('/issues/333/1'),
        $link('/issues/333/1', ['navigate' => true], 'Open navigate modal', 'open-navigate-modal'),
    ]));
    Route::get('333/{step}', fn (int $step) => Inertia::modal('Issues/StepModal', [
        'name' => "step-{$step}",
        'next' => $step < 2 ? '/issues/333/'.($step + 1) : null,
    ])->baseUrl('/issues'))->whereNumber('step');

    Route::get('298', fn () => $scenario(298, [$link('/issues/298/parent')]));
    Route::get('298/{name}', fn (string $name) => Inertia::modal('Issues/StepModal', [
        'name' => $name,
        'random' => Str::random(),
        'next' => $name === 'parent' ? '/issues/298/child' : null,
    ])->baseUrl('/issues/298'))->whereIn('name', ['parent', 'child']);
});
