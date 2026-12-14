<?php

/*
 * Scenarios for the issues and pull requests reported against Inertia Modal 3.x,
 * on the pages that routes/issues.php defines.
 */

it('loads more items of an InfiniteScroll prop in a modal (#156)', function () {
    $page = visit('/issues/156')
        ->click("[data-testid='open-modal']")
        ->assertPresent(waitForModalSelector());

    $page->script("document.querySelector('.im-dialog [data-testid=\"scroll-user\"]:last-of-type').scrollIntoView()");

    $page->assertPresent("[data-testid='scroll-user']:nth-of-type(8)")
        ->assertPathIs('/issues/156')
        ->assertNoJavaScriptErrors();
});

it('replaces the modal when the server marks the response with replace() (#184)', function () {
    $page = visit('/issues/184')
        ->click("[data-testid='open-modal']")
        ->assertPresent(waitForModalSelector())
        ->assertSeeIn(modalSelector(), 'Modal step-1')
        ->click("[data-testid='next-step-1']")
        ->assertSeeIn(modalSelector(), 'Modal step-2')
        ->click("[data-testid='next-step-2']")
        ->assertSeeIn(modalSelector(), 'Modal step-3');

    $page->assertNotPresent(modalSelector(1))
        ->assertCount('.im-dialog', 1)
        ->assertNoJavaScriptErrors();
});

it('keeps the page usable while a non-blocking modal is open (#187)', function () {
    $page = visit('/issues/187')
        ->click("[data-testid='open-modal']")
        ->assertPresent(waitForModalSelector())
        ->click("[data-testid='page-button']")
        ->assertSeeIn("[data-testid='page-button']", 'clicked 1 times')
        ->assertPresent(waitForModalSelector())
        ->assertMissing('.im-backdrop');

    $page->assertNoJavaScriptErrors();
});

it('renders a modal into the element of the portal option (#189)', function () {
    visit('/issues/189')
        ->click("[data-testid='open-modal']")
        ->assertPresent('#scenario-portal '.waitForModalSelector())
        ->assertNoJavaScriptErrors();
});

it('updates the URL for nested navigate modals and closes them with Back (#195, #149)', function () {
    $page = visit('/issues/195')
        ->click("[data-testid='open-modal']")
        ->assertPresent(waitForModalSelector())
        ->assertPathIs('/issues/195/1')
        ->click("[data-testid='next-step-1']")
        ->assertPresent(waitForModalSelector(1))
        ->assertPathIs('/issues/195/2')
        ->back();

    waitUntilMissingModal($page, 1)
        ->assertPresent(waitForModalSelector())
        ->assertPathIs('/issues/195/1')
        ->back();

    waitUntilMissingModal($page)
        ->assertPathIs('/issues/195')
        ->assertNoJavaScriptErrors();
});

it('closes a local modal with its close button (#203)', function () {
    $page = visit('/issues/212')
        ->click("[data-testid='open-modal']")
        ->assertPresent(waitForModalSelector());

    clickModalCloseButton($page);

    waitUntilMissingModal($page)->assertNoJavaScriptErrors();
});

it('closes a local modal with useModal() in a child component (#212)', function () {
    $page = visit('/issues/212')
        ->click("[data-testid='open-modal']")
        ->assertPresent(waitForModalSelector())
        ->click("[data-testid='close-from-child']");

    waitUntilMissingModal($page)->assertNoJavaScriptErrors();
});

it('leaves a click with Ctrl or Cmd on a ModalLink to the browser (#209)', function () {
    $page = visit('/issues/209');

    $page->page()->locator("[data-testid='open-modal']")->click(['modifiers' => ['ControlOrMeta']]);

    // The click opened a new tab, so no modal opens here
    $page->wait(0.5);

    $page->assertNotPresent('.im-dialog')
        ->click("[data-testid='open-modal']")
        ->assertPresent(waitForModalSelector())
        ->assertNoJavaScriptErrors();
});

it('keeps a popover above the modal usable (#213)', function () {
    visit('/issues/213')
        ->click("[data-testid='open-modal']")
        ->assertPresent(waitForModalSelector())
        ->click("[data-testid='popover-trigger']")
        ->assertPresent(modalSelector().' .im-modal-portal [data-testid="popover"]')
        ->click('Editor')
        ->assertSeeIn("[data-testid='selected-role']", 'Selected: Editor')
        ->assertPresent(waitForModalSelector())
        ->assertNoJavaScriptErrors();
});

it('opens the modal of a direct visit rendered with the Blade components of Inertia (#215)', function () {
    $page = visit('/issues/215/modal')
        ->assertPresent(waitForModalSelector())
        ->assertSeeIn(modalSelector(), 'Modal direct')
        ->assertSee('#215 Visiting a modal URL directly')
        ->assertPathIs('/issues/215/modal');

    clickModalCloseButton($page);

    waitUntilMissingModal($page)
        ->assertPathIs('/issues/215')
        ->assertNoJavaScriptErrors();
});

it('keeps the modal open on validation errors and closes it when the server says so (#228)', function () {
    $page = visit('/issues/228')
        ->click("[data-testid='open-modal']")
        ->assertPresent(waitForModalSelector())
        ->press('Create')
        ->assertPresent("[data-testid='name-error']")
        ->assertPresent(waitForModalSelector())
        ->type('name', 'Report')
        ->press('Create');

    waitUntilMissingModal($page)
        ->assertSee('Created Report')
        ->assertPathIs('/issues/228')
        ->assertNoJavaScriptErrors();
});

it('renders the page a modal request redirects to, with its props (#263)', function () {
    visit('/issues/263')
        ->click("[data-testid='open-modal']")
        ->assertSee('Your session expired, please try again.')
        ->assertNotPresent('.im-dialog')
        ->assertPathIs('/issues/263');
});

it('keeps a modal open while its before-close callback says so (#267)', function () {
    $page = visit('/issues/267')
        ->click("[data-testid='open-modal']")
        ->assertPresent(waitForModalSelector())
        ->check("[data-testid='unsaved']");

    pressEscape($page);

    $page->assertSeeIn("[data-testid='kept-open']", 'escape');

    clickModalCloseButton($page);

    $page->assertSeeIn("[data-testid='kept-open']", 'close-button')
        ->assertPresent(waitForModalSelector())
        ->uncheck("[data-testid='unsaved']");

    pressEscape($page);

    waitUntilMissingModal($page)->assertNoJavaScriptErrors();
});

it('shows the error dialog when a modal request fails (#285)', function () {
    visit('/issues/285')
        ->click("[data-testid='open-modal']")
        ->assertPresent('#inertia-error-dialog')
        ->assertNotPresent('.im-dialog');
});

it('reopens a local modal that is still closing (#290)', function () {
    $page = visit('/issues/290')
        ->click("[data-testid='open-modal']")
        ->assertPresent(waitForModalSelector())
        ->click("[data-testid='close-and-reopen']");

    $page->assertPresent(waitForModalSelector())
        ->assertCount('.im-dialog', 1);

    clickModalCloseButton($page);
    waitUntilMissingModal($page);

    $page->click("[data-testid='open-modal']")
        ->assertPresent(waitForModalSelector())
        ->assertNoJavaScriptErrors();
});

it('focuses the autofocus field of a modal (#293)', function () {
    $page = visit('/issues/293')
        ->click("[data-testid='open-modal']")
        ->assertPresent(waitForModalSelector());

    expect($page->script('document.activeElement.dataset.testid'))->toBe('autofocus-input');

    $page->assertNoJavaScriptErrors();
});

it('keeps once props when a modal reloads (#294)', function () {
    $page = visit('/issues/294')
        ->click("[data-testid='open-modal']")
        ->assertPresent(waitForModalSelector());

    $token = $page->text("[data-testid='token-once']");
    $random = $page->text("[data-testid='random-once']");

    $page->click("[data-testid='reload-once']")
        ->assertDontSeeIn("[data-testid='random-once']", $random)
        ->assertSeeIn("[data-testid='token-once']", $token)
        ->assertNoJavaScriptErrors();
});

it('closes a local modal of a persistent layout when navigating away (#297)', function () {
    $page = visit('/issues/297')
        ->assertSeeIn("[data-testid='page-name']", 'First page')
        ->click("[data-testid='open-modal']")
        ->assertPresent(waitForModalSelector())
        ->click("[data-testid='to-second-page']");

    waitUntilMissingModal($page)
        ->assertSeeIn("[data-testid='page-name']", 'Second page')
        ->assertPathIs('/issues/297/second')
        ->click("[data-testid='open-modal']")
        ->assertPresent(waitForModalSelector())
        ->assertNoJavaScriptErrors();
});

it('reloads only the top modal of nested modals (#298)', function () {
    $page = visit('/issues/298')
        ->click("[data-testid='open-modal']")
        ->assertPresent(waitForModalSelector())
        ->click("[data-testid='next-parent']")
        ->assertPresent(waitForModalSelector(1));

    $parent = $page->text("[data-testid='random-parent']");
    $child = $page->text("[data-testid='random-child']");

    $page->click("[data-testid='reload-child']")
        ->assertDontSeeIn("[data-testid='random-child']", $child)
        ->assertSeeIn("[data-testid='random-parent']", $parent)
        ->assertSeeIn(modalSelector(0), 'Modal parent')
        ->assertSeeIn(modalSelector(1), 'Modal child')
        ->assertNoJavaScriptErrors();
});

it('renders a page that fails to render once instead of remounting it without end (#299)', function () {
    $page = visit('/issues/299');

    $page->wait(0.5);

    $renders = $page->script('window.brokenPageRenders');

    // React retries a failed render a few times, then gives up
    $page->wait(0.5);

    expect($renders)->toBeGreaterThan(0)->toBeLessThan(10)
        ->and($page->script('window.brokenPageRenders'))->toBe($renders);
});

it('loads the deferred props of the page beneath a navigate modal from that page (#304)', function () {
    visit('/issues/304')
        ->click("[data-testid='open-modal']")
        ->assertPresent(waitForModalSelector())
        ->assertPathIs('/issues/304/create')
        ->waitForText('Count loaded from /issues/304')
        ->assertPresent("[data-testid='page-button']")
        ->assertPresent(waitForModalSelector())
        ->assertNoJavaScriptErrors();
});

it('keeps the page beneath and the validation errors when the form of a direct visit fails (#304)', function () {
    visit('/issues/304/create')
        ->assertPresent(waitForModalSelector())
        ->press('Create')
        ->assertPresent("[data-testid='name-error']")
        ->waitForText('Count loaded from /issues/304')
        ->assertPresent("[data-testid='name-error']")
        ->assertPresent("[data-testid='page-button']")
        ->assertPathIs('/issues/304/create')
        ->assertNoJavaScriptErrors();
});

it('loads the deferred props of the page beneath again when the server closes the modal (#304)', function () {
    $submit = fn ($page) => waitUntilMissingModal($page->assertPresent(waitForModalSelector())->type('name', 'Anna')->press('Create'))
        ->assertPathIs('/issues/304')
        ->waitForText('Count loaded from /issues/304')
        ->assertNoJavaScriptErrors();

    $submit(visit('/issues/304')->waitForText('Count loaded from /issues/304')->click("[data-testid='open-modal']"));
    $submit(visit('/issues/304/create'));
});

it('keeps the page beneath a navigate modal mounted when the modal closes (#308)', function (bool $encrypt) {
    config(['inertia.history.encrypt' => $encrypt]);

    $page = visit('/issues/308')
        ->assertScript("JSON.parse(document.querySelector('script[data-page]').textContent).encryptHistory === true", $encrypt)
        ->click("[data-testid='page-button']")
        ->assertSeeIn("[data-testid='page-button']", 'clicked 1 times')
        ->click("[data-testid='open-modal']")
        ->assertPresent(waitForModalSelector())
        ->assertPathIs('/issues/308/elsewhere');

    clickModalCloseButton($page);

    waitUntilMissingModal($page)
        ->wait(0.5)
        ->assertPathIs('/issues/308')
        ->assertSeeIn("[data-testid='page-button']", 'clicked 1 times')
        ->click("[data-testid='open-modal']")
        ->assertPresent(waitForModalSelector())
        ->back();

    waitUntilMissingModal($page)
        ->wait(0.5)
        ->assertPathIs('/issues/308')
        ->assertSeeIn("[data-testid='page-button']", 'clicked 1 times')
        ->assertNoJavaScriptErrors();
})->with(['plain history' => false, 'encrypted history' => true]);

it('stays on the page that the form of a navigate modal redirected to with closeModal() (#308)', function (bool $encrypt, string $link, string $url) {
    config(['inertia.history.encrypt' => $encrypt]);

    $page = visit('/issues/308')
        ->click("[data-testid='{$link}']")
        ->assertPresent(waitForModalSelector())
        ->type('name', 'Anna')
        ->press('Create');

    waitUntilMissingModal($page)
        ->wait(0.5)
        ->assertScript('location.pathname + location.search', $url)
        ->assertSee('Closing a navigate modal, also with encrypted history')
        ->back()
        ->assertScript('location.pathname + location.search', '/issues/308')
        ->assertPresent("[data-testid='page-button']")
        ->assertNotPresent(modalSelector())
        ->assertNoJavaScriptErrors();
})->with(['plain history' => false, 'encrypted history' => true])->with([
    'another page' => ['open-modal', '/issues'],
    'the page beneath with a query string' => ['open-query-modal', '/issues/308?saved=1'],
]);

it('loads the deferred props of a modal again after a reload or a save that redirects back to it (#309)', function (string $link, string $action) {
    $page = visit('/issues/309')
        ->click("[data-testid='{$link}']")
        ->assertPresent(waitForModalSelector())
        ->assertSeeIn("[data-testid='roles']", 'Roles loaded');

    $before = $page->text("[data-testid='roles']");

    if ($action === 'reload') {
        $page->press('Reload')->assertSeeIn("[data-testid='reloaded']", 'Reloaded');
    } else {
        $page->type('name', 'Anna')->press('Save')->assertSeeIn("[data-testid='saved']", 'Saved Anna');
    }

    $page->assertSeeIn("[data-testid='roles']", 'Roles loaded')
        ->assertDontSeeIn("[data-testid='roles']", $before)
        ->assertNoJavaScriptErrors();
})->with([
    'modal' => 'open-modal',
    'navigate modal' => 'open-navigate-modal',
])->with(['reload', 'save']);

it('keeps the validation errors of a modal while its deferred props load again (#309)', function () {
    $page = visit('/issues/309')
        ->click("[data-testid='open-navigate-modal']")
        ->assertPresent(waitForModalSelector())
        ->assertSeeIn("[data-testid='roles']", 'Roles loaded');

    $before = $page->text("[data-testid='roles']");

    $page->press('Save')
        ->assertSeeIn("[data-testid='name-error']", 'The name field is required')
        ->assertSeeIn("[data-testid='roles']", 'Roles loaded')
        ->assertDontSeeIn("[data-testid='roles']", $before)
        ->assertSeeIn("[data-testid='name-error']", 'The name field is required')
        ->assertNoJavaScriptErrors();
});

it('keeps the page a form was submitted from mounted beneath the modal it redirects to (#311)', function () {
    $page = visit('/issues/311')
        ->assertSeeIn("[data-testid='count']", 'Count loaded')
        ->click("[data-testid='page-button']")
        ->click("[data-testid='page-button']");

    $count = $page->text("[data-testid='count']");

    $page->click("[data-testid='page-post']")
        ->assertPresent(waitForModalSelector())
        ->assertSeeIn(modalSelector(), 'Modal two-factor')
        ->assertPathIs('/issues/311/two-factor')
        ->assertSeeIn("[data-testid='page-button']", 'clicked 2 times')
        ->assertSeeIn("[data-testid='count']", $count);

    clickModalCloseButton($page);

    $page->assertNotPresent(modalSelector())
        ->assertPathIs('/issues/311')
        ->assertSeeIn("[data-testid='page-button']", 'clicked 2 times')
        ->assertNoJavaScriptErrors();
});

it('keeps the page mounted when a form in a navigate modal over it redirects to another modal (#311)', function () {
    $page = visit('/issues/311')
        ->click("[data-testid='page-button']")
        ->click("[data-testid='open-modal']")
        ->assertPresent(waitForModalSelector())
        ->type('name', 'Anna')
        ->press('Create')
        ->assertPresent(waitForModalSelector(1))
        ->assertSeeIn(modalSelector(1), 'Modal two-factor')
        ->assertPathIs('/issues/311/two-factor')
        ->assertSeeIn("[data-testid='page-button']", 'clicked 1 times');

    clickModalCloseButton($page, 1);

    $page->assertPathIs('/issues/311/find');

    clickModalCloseButton($page);

    $page->assertNotPresent(modalSelector())
        ->assertPathIs('/issues/311')
        ->assertSeeIn("[data-testid='page-button']", 'clicked 1 times')
        ->assertNoJavaScriptErrors();
});

it('keeps the page beneath mounted on Back and Forward between navigate modals (#313)', function (bool $encrypt) {
    config(['inertia.history.encrypt' => $encrypt]);

    $page = visit('/issues/313')
        ->assertScript("JSON.parse(document.querySelector('script[data-page]').textContent).encryptHistory === true", $encrypt)
        ->click("[data-testid='page-button']")
        ->click("[data-testid='open-modal']")
        ->assertPresent(waitForModalSelector())
        ->click("[data-testid='next-step-1']")
        ->assertPresent(waitForModalSelector(1))
        ->assertPathIs('/issues/313/2')
        ->back();

    // Back to the modal beneath closes only the top one
    waitUntilMissingModal($page, 1)
        ->assertSeeIn(modalSelector(), 'Modal step-1')
        ->assertPathIs('/issues/313/1')
        ->assertSeeIn("[data-testid='page-button']", 'clicked 1 times')
        ->forward()
        ->assertPresent(waitForModalSelector(1))
        ->assertSeeIn(modalSelector(1), 'Modal step-2')
        ->assertPathIs('/issues/313/2')
        ->assertSeeIn("[data-testid='page-button']", 'clicked 1 times')
        ->back();

    waitUntilMissingModal($page, 1)->back();

    waitUntilMissingModal($page)
        ->assertPathIs('/issues/313')
        ->assertSeeIn("[data-testid='page-button']", 'clicked 1 times')
        ->forward()
        ->assertPresent(waitForModalSelector())
        ->assertSeeIn(modalSelector(), 'Modal step-1')
        ->assertPathIs('/issues/313/1')
        ->assertSeeIn("[data-testid='page-button']", 'clicked 1 times')
        ->assertNoJavaScriptErrors();
})->with(['plain history' => false, 'encrypted history' => true]);

it('opens a kept local modal again with the options of the new visit (#320)', function () {
    $page = visit('/issues/320')
        ->click("[data-testid='open-modal']")
        ->assertPresent(waitForModalSelector())
        ->assertPresent(modalSelector().' [class*="sm:max-w-iui-modal-lg"]')
        ->assertPresent(closeButtonSelector())
        ->click("[data-testid='close-modal']");

    waitUntilMissingModal($page)
        ->click("[data-testid='open-small-modal']")
        ->assertPresent(waitForModalSelector())
        ->assertPresent(modalSelector().' [class*="sm:max-w-iui-modal-sm"]')
        ->assertNotPresent(closeButtonSelector())
        ->click("[data-testid='close-modal']");

    // Without options, it has those of the Modal again
    waitUntilMissingModal($page)
        ->click("[data-testid='open-modal']")
        ->assertPresent(waitForModalSelector())
        ->assertPresent(modalSelector().' [class*="sm:max-w-iui-modal-lg"]')
        ->assertPresent(closeButtonSelector())
        ->assertNoJavaScriptErrors();
});

it('reloads the page beneath from the close event of a modal (#329)', function (string $link, bool $navigate) {
    $page = visit('/issues/329')->assertPresent("[data-testid='count']");
    $count = $page->text("[data-testid='count']");

    $page->click("[data-testid='page-button']")
        ->click("[data-testid='{$link}']")
        ->assertPresent(waitForModalSelector());

    clickModalCloseButton($page);

    waitUntilMissingModal($page)
        ->assertPathIs('/issues/329')
        ->assertDontSeeIn("[data-testid='count']", $count)
        ->assertSeeIn("[data-testid='page-button']", 'clicked 1 times');

    if ($navigate) {
        // The reload left the history entry of the modal alone, so Forward opens it again over the reloaded page
        $page->forward()
            ->assertPresent(waitForModalSelector())
            ->assertSeeIn(modalSelector(), 'Sync the invoice')
            ->assertPathIs('/issues/329/modal')
            ->assertDontSeeIn("[data-testid='count']", $count)
            ->assertSeeIn("[data-testid='page-button']", 'clicked 1 times');
    }

    $page->assertNoJavaScriptErrors();
})->with([
    'a modal' => ['open-modal', false],
    'a navigate modal' => ['open-navigate-modal', true],
]);

it('reloads the page beneath from the close event of a navigate modal that Back closed (#329)', function () {
    $page = visit('/issues/329')->assertPresent("[data-testid='count']");
    $count = $page->text("[data-testid='count']");

    $page->click("[data-testid='page-button']")
        ->click("[data-testid='open-navigate-modal']")
        ->assertPresent(waitForModalSelector())
        ->back();

    waitUntilMissingModal($page)
        ->assertPathIs('/issues/329')
        ->assertDontSeeIn("[data-testid='count']", $count)
        ->assertSeeIn("[data-testid='page-button']", 'clicked 1 times')
        ->assertNoJavaScriptErrors();
});

it('reloads the page beneath once the user closes a modal that reloads on close (#329)', function (string $link, bool $back) {
    $page = visit('/issues/329')->assertPresent("[data-testid='count']");
    $count = $page->text("[data-testid='count']");

    $page->click("[data-testid='page-button']")
        ->click("[data-testid='{$link}']")
        ->assertPresent(waitForModalSelector());

    $back ? $page->back() : clickModalCloseButton($page);

    waitUntilMissingModal($page)
        ->assertPathIs('/issues/329')
        ->assertDontSeeIn("[data-testid='count']", $count)
        ->assertSeeIn("[data-testid='page-button']", 'clicked 1 times')
        ->assertNoJavaScriptErrors();
})->with([
    'a modal' => ['open-reload-on-close', false],
    'a navigate modal' => ['open-navigate-reload-on-close', false],
    'a navigate modal that Back closes' => ['open-navigate-reload-on-close', true],
]);

it('reloads only the props of the page beneath that a modal asks for once the user closes it (#329)', function () {
    $page = visit('/issues/329')->assertPresent("[data-testid='stamp']");
    $count = $page->text("[data-testid='count']");
    $stamp = $page->text("[data-testid='stamp']");

    $page->click("[data-testid='open-reload-only']")->assertPresent(waitForModalSelector());

    clickModalCloseButton($page);

    waitUntilMissingModal($page)
        ->assertDontSeeIn("[data-testid='count']", $count)
        ->assertSeeIn("[data-testid='stamp']", $stamp)
        ->assertNoJavaScriptErrors();
});

it('reloads the modal beneath instead of the page once the user closes a modal on top of it (#329)', function () {
    $page = visit('/issues/329')->assertPresent("[data-testid='count']");
    $count = $page->text("[data-testid='count']");

    $page->click("[data-testid='open-invoice']")->assertPresent(waitForModalSelector());

    $invoice = $page->text("[data-testid='count-invoice']");

    $page->click("[data-testid='open-line']")->assertPresent(waitForModalSelector(1));

    clickModalCloseButton($page, 1);

    waitUntilMissingModal($page, 1)
        ->assertPresent(modalSelector())
        ->assertDontSeeIn("[data-testid='count-invoice']", $invoice)
        ->assertSeeIn("[data-testid='count']", $count)
        ->assertNoJavaScriptErrors();
});

it('blocks the page or not as the visit that opens a kept local modal again asks', function () {
    $page = visit('/issues/320')
        ->click("[data-testid='open-modal']")
        ->assertPresent(waitForModalSelector())
        ->assertVisible('.im-backdrop')
        ->click("[data-testid='close-modal']");

    waitUntilMissingModal($page)
        ->click("[data-testid='open-non-blocking']")
        ->assertPresent(waitForModalSelector())
        ->click("[data-testid='page-button']")
        ->assertSeeIn("[data-testid='page-button']", 'clicked 1 times')
        ->assertPresent(waitForModalSelector())
        ->assertMissing('.im-backdrop')
        ->click("[data-testid='close-modal']");

    // Without options, it blocks the page again, like the Modal does by default
    waitUntilMissingModal($page)
        ->click("[data-testid='open-modal']")
        ->assertPresent(waitForModalSelector())
        ->assertVisible('.im-backdrop')
        ->assertNoJavaScriptErrors();
});

it('keeps the page beneath a modal that loads with a full page visit after a deploy changed the asset version (#333)', function (array $before, string $link, string $modal) {
    $page = visit('/issues/333')->assertPresent("[data-testid='page-button']");

    foreach ($before as $click) {
        $page->click("[data-testid='{$click}']")->assertPresent(waitForModalSelector());
    }

    deployNewAssets();

    // An error the page logs before it unloads stays in session storage
    $page->script("window.beforeDeploy = true; console.error = (error) => error instanceof Error && sessionStorage.setItem('error', String(error))");

    $page->click("[data-testid='{$link}']")
        ->assertPresent(waitForModalSelector())
        ->assertSeeIn(modalSelector(), "Modal {$modal}")
        ->assertScript('typeof window.beforeDeploy', 'undefined')
        ->assertScript("sessionStorage.getItem('error') === null")
        ->assertPathIs('/issues/333/'.substr($modal, -1))
        ->assertPresent("[data-testid='page-button']")
        ->assertDontSee('Reported issues');

    clickModalCloseButton($page);

    waitUntilMissingModal($page)
        ->assertPathIs('/issues/333')
        ->assertPresent("[data-testid='page-button']")
        ->assertNoJavaScriptErrors();
})->with([
    'a modal' => [[], 'open-modal', 'step-1'],
    'a navigate modal' => [[], 'open-navigate-modal', 'step-1'],
    'a modal on top of another' => [['open-modal'], 'next-step-1', 'step-2'],
]);

it('keeps the page when a listener cancels the full page visit after a deploy changed the asset version (#333)', function () {
    $page = visit('/issues/333')->assertPresent("[data-testid='page-button']");

    deployNewAssets();

    // Like router.on('location', () => false), which cancels the event, such as to show a toast instead
    $page->script("window.beforeDeploy = true; document.addEventListener('inertia:location', (event) => { event.preventDefault(); window.versionChange = event.detail.versionChange })");

    $page->click("[data-testid='open-modal']")
        ->assertScript('window.versionChange', true)
        ->assertScript('window.beforeDeploy', true)
        ->assertPathIs('/issues/333')
        ->assertNotPresent(modalSelector())
        ->assertNoJavaScriptErrors();
});

it('opens a modal that loads longer than the progress delay while Inertia\'s progress bar is off (#317)', function () {
    visit('/issues/317')
        ->click("[data-testid='open-modal']")
        ->assertPresent(waitForModalSelector())
        ->assertSeeIn(modalSelector(), 'Modal slow')
        ->assertNotPresent('#nprogress')
        ->assertNoJavaScriptErrors();
});
