<?php

use App\Models\User;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Str;
use Inertia\Inertia;

/*
 * Scenarios for the issues and pull requests reported against Inertia Modal 3.x.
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
];

/**
 * A page with links that open the modals of a scenario.
 *
 * @param  array<int, array{label: string, href: string, testid: string, attrs?: array<string, mixed>}>  $links
 */
$scenario = fn (int $issue, string $title, array $links) => Inertia::render('Issues/Scenario', [
    'issue' => $issue,
    'title' => $title,
    'links' => $links,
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

    Route::get('156', fn () => $scenario(156, 'InfiniteScroll in a modal', [$link('/issues/156/modal')]));
    Route::get('156/modal', fn () => Inertia::modal('Issues/InfiniteScrollModal', [
        'users' => Inertia::scroll(fn () => User::query()->orderBy('id')->paginate(4)),
    ])->baseUrl('/issues/156'));

    Route::get('184', fn () => $scenario(184, 'A server modal replaces the one it opened from', [$link('/issues/184/1')]));
    Route::get('184/{step}', fn (int $step) => Inertia::modal('Issues/StepModal', [
        'name' => "step-{$step}",
        'next' => $step < 3 ? '/issues/184/'.($step + 1) : null,
    ])->replace($step > 1)->baseUrl('/issues/184'))->whereNumber('step');

    Route::get('187', fn () => $scenario(187, 'Using the page while a non-blocking modal is open', [$link('/issues/modal', ['blocking' => false])]));

    Route::get('189', fn () => $scenario(189, 'Rendering a modal into another element', [$link('/issues/modal', ['portal' => '#scenario-portal'])]));

    Route::get('195', fn () => $scenario(195, 'Nested modals with navigate update the URL and the history', [$link('/issues/195/1', ['navigate' => true])]));
    Route::get('195/{step}', fn (int $step) => Inertia::modal('Issues/StepModal', [
        'name' => "step-{$step}",
        'next' => $step < 2 ? '/issues/195/'.($step + 1) : null,
        'navigate' => true,
    ])->baseUrl('/issues/195'))->whereNumber('step');

    Route::get('209', fn () => $scenario(209, 'Ctrl+click opens a ModalLink in a new tab', [$link('/issues/modal')]));

    Route::get('212', fn () => Inertia::render('Issues/LocalUseModal'));

    Route::get('213', fn () => $scenario(213, 'A popover inside a modal', [$link('/issues/213/modal')]));
    Route::get('213/modal', fn () => Inertia::modal('Issues/PopoverModal')->baseUrl('/issues/213'));

    Route::get('215', fn () => $scenario(215, 'Visiting a modal URL directly', [$link('/issues/215/modal', ['navigate' => true])]));
    Route::get('215/modal', function () {
        // The root view of the report renders the page with Inertia's Blade components
        Inertia::setRootView('app-component');

        return Inertia::modal('Issues/StepModal', ['name' => 'direct'])->baseUrl('/issues/215');
    });

    Route::get('228', fn () => $scenario(228, 'Closing a modal from the server after a form submission', [$link('/issues/228/create')]));
    Route::get('228/create', fn () => Inertia::modal('Issues/ServerCloseModal')->baseUrl('/issues/228'));
    Route::post('228', function () {
        $data = request()->validate(['name' => 'required|min:3']);

        return back()->with('message', "Created {$data['name']}")->closeModal();
    });

    Route::get('263', fn () => $scenario(263, 'A modal request that redirects to a page', [$link('/issues/263/expired')]));
    Route::get('263/expired', fn () => redirect('/issues/263')->with('message', 'Your session expired, please try again.'));

    Route::get('267', fn () => $scenario(267, 'Keeping a modal open with a before-close callback', [$link('/issues/267/modal')]));
    Route::get('267/modal', fn () => Inertia::modal('Issues/BeforeCloseModal')->baseUrl('/issues/267'));

    Route::get('285', fn () => $scenario(285, 'A failed modal request shows the error dialog', [$link('/issues/285/error')]));
    Route::get('285/error', fn () => throw new RuntimeException('The modal failed to load.'));

    Route::get('290', fn () => Inertia::render('Issues/ReopenWhileClosing'));

    Route::get('293', fn () => $scenario(293, 'An autofocus field inside a modal', [$link('/issues/293/modal')]));
    Route::get('293/modal', fn () => Inertia::modal('Issues/AutofocusModal')->baseUrl('/issues/293'));

    Route::get('294', fn () => $scenario(294, 'Once props aren\'t sent again when a modal reloads', [$link('/issues/294/modal')]));
    Route::get('294/modal', fn () => Inertia::modal('Issues/StepModal', [
        'name' => 'once',
        'random' => Str::random(),
        'token' => Inertia::once(fn () => Str::random()),
    ])->baseUrl('/issues/294'));

    Route::get('297', fn () => Inertia::render('Issues/PersistentLayoutFirst'));
    Route::get('297/second', fn () => Inertia::render('Issues/PersistentLayoutSecond'));

    Route::get('299', fn () => Inertia::render('Issues/BrokenPage'));

    Route::get('298', fn () => $scenario(298, 'Reloading the top of nested modals', [$link('/issues/298/parent')]));
    Route::get('298/{name}', fn (string $name) => Inertia::modal('Issues/StepModal', [
        'name' => $name,
        'random' => Str::random(),
        'next' => $name === 'parent' ? '/issues/298/child' : null,
    ])->baseUrl('/issues/298'))->whereIn('name', ['parent', 'child']);
});
