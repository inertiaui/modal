<?php

use Pest\Browser\Api\AwaitableWebpage;
use Pest\Browser\Api\Webpage;

/*
 * The dismissal and focus options, on the local modals of the Dismissal page.
 * Its prevented log lists the close-prevented events as reason:preventedBy.
 */

/**
 * The ID of the element that has focus.
 */
function focusedId(Webpage|AwaitableWebpage $page): ?string
{
    return $page->script('document.activeElement?.id || null');
}

/**
 * Whether the html element has the open-state attribute.
 */
function documentHasOpenModal(Webpage|AwaitableWebpage $page): bool
{
    return $page->script("document.documentElement.hasAttribute('data-inertiaui-modal-open')");
}

it('turns off Escape alone with closeOnEscape, while an outside click still closes the modal', function () {
    $page = visit('/dismissal')
        ->click("[data-testid='open-no-escape']")
        ->assertPresent(waitForModalSelector());

    pressEscape($page);

    $page->assertSeeIn("[data-testid='prevented-log']", 'escape:closeOnEscape')
        ->assertPresent(waitForModalSelector());

    clickOutsideModal($page);
    waitUntilMissingModal($page);

    // Turning off outside clicks leaves Escape working
    $page->click("[data-testid='open-no-outside']")->assertPresent(waitForModalSelector());

    pressEscape($page);
    waitUntilMissingModal($page)->assertNoJavaScriptErrors();
});

it('emits close-prevented with what kept the modal open', function (string $link, string $attempt, string $logged) {
    $page = visit('/dismissal')
        ->click("[data-testid='{$link}']")
        ->assertPresent(waitForModalSelector());

    dismissModal($page, $attempt);

    $page->assertSeeIn("[data-testid='prevented-log']", $logged)
        ->assertPresent(waitForModalSelector())
        ->assertNoJavaScriptErrors();
})->with([
    'outside clicks turned off' => ['open-no-outside', 'outside', 'outside:closeOnClickOutside'],
    'escape with closeExplicitly' => ['open-explicit', 'escape', 'escape:closeExplicitly'],
    'outside click with closeExplicitly' => ['open-explicit', 'outside', 'outside:closeExplicitly'],
    'escape with a before-close callback' => ['open-guarded', 'escape', 'escape:beforeClose'],
    'outside click with a before-close callback' => ['open-guarded', 'outside', 'outside:beforeClose'],
]);

it('pulses the panel while it shows that a close was prevented', function () {
    $page = visit('/dismissal')
        ->click("[data-testid='open-explicit']")
        ->assertPresent(waitForModalSelector());

    $page->script(<<<'JS'
        const panel = document.querySelector('.im-modal-content')
        window.pulses = []
        new MutationObserver(() => window.pulses.push({
            value: panel.getAttribute('data-close-prevented'),
            animations: panel.getAnimations().map((animation) => animation.animationName ?? null),
        })).observe(panel, { attributeFilter: ['data-close-prevented'] })
    JS);

    clickOutsideModal($page);

    $page->assertSeeIn("[data-testid='prevented-log']", 'outside:closeExplicitly')
        ->assertNotPresent('.im-modal-content[data-close-prevented]');

    expect($page->script('window.pulses'))->toBe([
        ['value' => 'outside', 'animations' => ['iui-modal-close-prevented']],
        ['value' => null, 'animations' => []],
    ]);

    $page->assertPresent(waitForModalSelector())->assertNoJavaScriptErrors();
});

it('keeps the modal open on a click in an element with data-inertiaui-portal', function () {
    $page = visit('/dismissal')
        ->click("[data-testid='open-profile']")
        ->assertPresent(waitForModalSelector())
        ->click("[data-testid='save-draft']")
        ->assertPresent("[data-testid='toast']")
        ->click("[data-testid='undo-toast']")
        ->assertNotPresent("[data-testid='toast']")
        ->wait(0.5);

    $page->assertPresent(waitForModalSelector());

    clickOutsideModal($page);
    waitUntilMissingModal($page)->assertNoJavaScriptErrors();
});

it('focuses the initialFocus element instead of the autofocus element', function () {
    $page = visit('/dismissal')
        ->click("[data-testid='open-profile']")
        ->assertPresent(waitForModalSelector());

    expect(focusedId($page))->toBe('name');

    clickModalCloseButton($page);
    waitUntilMissingModal($page);

    $page->click("[data-testid='open-initial-focus']")->assertPresent(waitForModalSelector());

    expect(focusedId($page))->toBe('email');

    $page->assertNoJavaScriptErrors();
});

it('focuses the finalFocus element once the modal closes, when its trigger is gone', function () {
    $page = visit('/dismissal')
        ->click("[data-testid='remove-Ann']")
        ->assertPresent(waitForModalSelector())
        ->click("[data-testid='confirm-remove']");

    waitUntilMissingModal($page)->assertNotPresent("[data-testid='member-Ann']");

    expect(focusedId($page))->toBe('dismissal-heading');

    $page->assertNoJavaScriptErrors();
});

it('closes the modal beneath on a second Escape while the modal on top plays its leave transition', function () {
    $page = visit('/dismissal')
        ->click("[data-testid='open-profile']")
        ->assertPresent(waitForModalSelector())
        ->click("[data-testid='open-nested']")
        ->assertPresent(waitForModalSelector(1));

    pressEscape($page);
    pressEscape($page);

    waitUntilMissingModal($page, 1);
    waitUntilMissingModal($page);

    $page->assertNoJavaScriptErrors();
});

it('focuses the finalFocus element of the top modal once every modal closed at once', function () {
    $page = visit('/dismissal')
        ->click("[data-testid='open-profile']")
        ->assertPresent(waitForModalSelector())
        ->click("[data-testid='open-nested']")
        ->assertPresent(waitForModalSelector(1))
        ->click("[data-testid='close-all']");

    waitUntilMissingModal($page, 1);
    waitUntilMissingModal($page);

    expect(focusedId($page))->toBe('dismissal-heading');

    $page->assertNoJavaScriptErrors();
});

it('applies the options of a ModalConfig built on the server', function () {
    $page = visit('/dismissal')
        ->click("[data-testid='open-server-visit']")
        ->assertPresent(waitForModalSelector());

    expect(focusedId($page))->toBe('email');

    pressEscape($page);

    $page->assertSeeIn("[data-testid='prevented-log']", 'escape:closeOnEscape')
        ->assertPresent(waitForModalSelector());

    clickModalCloseButton($page);
    waitUntilMissingModal($page);

    expect(focusedId($page))->toBe('dismissal-heading');

    $page->assertNoJavaScriptErrors();
});

it('sets data-inertiaui-modal-open on the html element while a blocking modal is open', function () {
    $page = visit('/dismissal')->assertSee('Dismissal and Focus');

    expect(documentHasOpenModal($page))->toBeFalse();

    $page->click("[data-testid='open-profile']")
        ->assertPresent(waitForModalSelector())
        ->click("[data-testid='open-nested']")
        ->assertPresent(waitForModalSelector(1));

    expect(documentHasOpenModal($page))->toBeTrue();

    $page->click("[data-testid='close-nested']");
    waitUntilMissingModal($page, 1);

    expect(documentHasOpenModal($page))->toBeTrue();

    clickModalCloseButton($page);
    waitUntilMissingModal($page);

    expect(documentHasOpenModal($page))->toBeFalse();

    // A modal that leaves the page interactive doesn't count
    $page->click("[data-testid='open-non-blocking']")->assertPresent(waitForModalSelector());

    expect(documentHasOpenModal($page))->toBeFalse();

    $page->assertNoJavaScriptErrors();
});
