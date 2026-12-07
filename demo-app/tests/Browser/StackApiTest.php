<?php

use Pest\Browser\Api\AwaitableWebpage;
use Pest\Browser\Api\Webpage;

/*
 * The stack API on the /stack-api page: results from closed modals, closing
 * several modals from the server, guarded unsaved changes, instant modals,
 * kept local modals, and a modal opened from a component.
 */

/**
 * Answer the alert dialog that a guard opens above the modal: Confirm
 * discards the changes, and Cancel keeps the modal open.
 */
function answerGuard(Webpage|AwaitableWebpage $page, bool $discard): Webpage|AwaitableWebpage
{
    $page->assertPresent(waitForModalSelector(1))
        ->assertPresent(alertDialogSelector(1))
        ->assertSeeIn(modalSelector(1).' .im-modal-title', 'You have unsaved changes. Do you want to discard them?')
        ->click(modalSelector(1).($discard ? ' .im-alert-dialog-action' : ' .im-alert-dialog-cancel'));

    return waitUntilMissingModal($page, 1);
}

it('returns the result of each modal to the modal or page that opened it', function () {
    $page = visit('/stack-api')
        ->click("[data-testid='open-team']")
        ->assertPresent(waitForModalSelector())
        ->click("[data-testid='choose-role']")
        ->assertPresent(waitForModalSelector(1))
        ->fill("[data-testid='role-name']", 'Ed')
        ->click("[data-testid='save-role']")
        ->assertSeeIn("[data-testid='role-error']", 'at least 3 characters')
        ->assertPresent(waitForModalSelector(1))
        ->fill("[data-testid='role-name']", 'Editor')
        ->click("[data-testid='save-role']");

    waitUntilMissingModal($page, 1)
        ->assertPresent(waitForModalSelector())
        ->assertSeeIn("[data-testid='team-role']", 'Editor')
        ->assertSeeIn("[data-testid='team-result']", 'none')
        ->click("[data-testid='team-done']");

    waitUntilMissingModal($page)
        ->assertSeeIn("[data-testid='team-result']", '{"team":"Acme","role":"Editor"}')
        ->assertNoJavaScriptErrors();
});

it('gives the result of modals closed from the server to the modal that stays open', function () {
    $page = visit('/stack-api')
        ->click("[data-testid='open-team']")
        ->assertPresent(waitForModalSelector())
        ->click("[data-testid='add-member']")
        ->assertPresent(waitForModalSelector(1))
        ->click("[data-testid='member-role']")
        ->assertPresent(waitForModalSelector(2))
        ->fill("[data-testid='role-name']", 'Reviewer')
        ->click("[data-testid='save-role']");

    waitUntilMissingModal($page, 2);
    waitUntilMissingModal($page, 1)
        ->assertPresent(waitForModalSelector())
        ->assertCount('.im-dialog', 1)
        ->assertSeeIn("[data-testid='team-member']", 'Reviewer')
        ->assertSeeIn("[data-testid='team-role']", 'none')
        ->assertNoJavaScriptErrors();
});

it('keeps a guarded modal open on an Inertia visit, a close, and Back while the user cancels the alert dialog, and closes it once they confirm', function () {
    $page = visit('/stack-api')
        ->click("[data-testid='open-draft']")
        ->assertPresent(waitForModalSelector())
        ->assertPathIs('/stack-api/draft');

    // Without changes, nothing asks
    clickModalCloseButton($page);
    waitUntilMissingModal($page)->assertPathIs('/stack-api');

    $page->click("[data-testid='open-draft']")
        ->assertPresent(waitForModalSelector())
        ->fill("[data-testid='draft-title']", 'Release notes')
        ->click("[data-testid='leave']");

    answerGuard($page, false)->assertPathIs('/stack-api/draft');

    clickModalCloseButton($page);
    answerGuard($page, false);

    // While the dialog asks, the address bar already shows the page Back goes to
    $page->back();
    $page->assertPresent(alertDialogSelector(1))->assertPathIs('/stack-api');
    answerGuard($page, false)
        ->assertPathIs('/stack-api/draft')
        ->assertPresent(waitForModalSelector())
        ->assertValue("[data-testid='draft-title']", 'Release notes');

    $page->back();
    answerGuard($page, true);

    waitUntilMissingModal($page)->assertPathIs('/stack-api');

    $page->click("[data-testid='open-draft']")
        ->assertPresent(waitForModalSelector())
        ->fill("[data-testid='draft-title']", 'Roadmap')
        ->click("[data-testid='leave']");

    answerGuard($page, true);

    waitUntilMissingModal($page)
        ->assertPathIs('/visit')
        ->assertNoJavaScriptErrors();
});

it('closes a guarded modal without asking once its form succeeds with closeOnSuccess, and keeps it open on a validation error', function () {
    $page = visit('/stack-api')
        ->click("[data-testid='open-draft']")
        ->assertPresent(waitForModalSelector())
        ->fill("[data-testid='draft-title']", 'Ab')
        ->click("[data-testid='save-draft']")
        ->assertSeeIn("[data-testid='draft-error']", 'at least 3 characters')
        ->assertPathIs('/stack-api/draft')
        ->assertNotPresent(modalSelector(1))
        ->fill("[data-testid='draft-title']", 'Release notes')
        ->click("[data-testid='save-draft']");

    waitUntilMissingModal($page)
        ->assertNotPresent(alertDialogSelector(1))
        ->assertPathIs('/stack-api')
        ->assertSeeIn("[data-testid='draft-result']", 'Release notes')
        ->assertNoJavaScriptErrors();
});

it('rises the alert dialog of a guard into place above the modal, focuses Cancel, and keeps the modal open on Escape and a click outside', function () {
    $page = visit('/stack-api')
        ->click("[data-testid='open-draft']")
        ->assertPresent(waitForModalSelector())
        ->fill("[data-testid='draft-title']", 'Release notes');

    foreach (['escape', 'outside'] as $dismissal) {
        clickModalCloseButton($page);

        // Read while it plays: the stacked entrance, not the zoom of a modal alone
        $entrance = $page->script(<<<'JS'
            new Promise((resolve) => {
                const read = () => {
                    const wrapper = document.querySelector('.im-dialog[data-inertiaui-modal-index="1"] .im-modal-wrapper')
                    const [animation] = wrapper?.getAnimations() ?? []

                    if (! animation) {
                        return requestAnimationFrame(read)
                    }

                    const { duration, easing } = animation.effect.getTiming()

                    resolve({ duration, easing, from: animation.effect.getKeyframes()[0].transform })
                }

                read()
            })
        JS);

        expect($entrance)->toBe(['duration' => 400, 'easing' => 'cubic-bezier(0.32, 0.72, 0, 1)', 'from' => 'translateY(1rem) scale(0.97)']);

        $page->assertPresent(waitForModalSelector(1))
            ->assertPresent(alertDialogSelector(1))
            ->assertScript("document.activeElement.textContent.trim() === 'Cancel'")
            ->assertScript("document.querySelector('".alertDialogSelector(1)."').contains(document.activeElement)");

        dismissModal($page, $dismissal, 1);

        waitUntilMissingModal($page, 1)
            ->assertPresent(waitForModalSelector())
            ->assertValue("[data-testid='draft-title']", 'Release notes')
            ->assertScript("document.querySelector('".modalSelector()."').contains(document.activeElement)");
    }

    clickModalCloseButton($page);
    answerGuard($page, true);

    waitUntilMissingModal($page)->assertNoJavaScriptErrors();
});

it('keeps taking the keys the user types in the field of a guarded modal once they cancel the alert dialog', function (float $delay) {
    $page = visit('/stack-api')
        ->click("[data-testid='open-draft']")
        ->assertPresent(waitForModalSelector())
        ->fill("[data-testid='draft-title']", 'Release');

    pressEscape($page)
        ->assertPresent(waitForModalSelector(1))
        ->click(modalSelector(1).' .im-alert-dialog-cancel')
        ->wait($delay);

    // Type without focusing the field again, like a user who keeps typing
    foreach (str_split(' notes') as $key) {
        $page->page()->keyDown($key);
        $page->page()->keyUp($key);
    }

    $page->assertValue("[data-testid='draft-title']", 'Release notes')
        ->assertNoJavaScriptErrors();
})->with([
    'during its leave motion' => 0.2,
    'after its leave motion' => 0.7,
]);

it('opens an instant modal at once with a loading panel, then shows its page in the same dialog', function () {
    $page = visit('/stack-api')
        ->click("[data-testid='open-slow']")
        ->assertPresent(modalSelector().' .im-loading')
        ->assertPresent(modalSelector().' [class*="sm:max-w-iui-modal-xl"]');

    $id = $page->script("() => document.querySelector('.im-dialog').dataset.inertiauiModalId");

    $page->assertSeeIn(modalSelector(), 'The page arrived after the loading panel.')
        ->assertNotPresent('.im-loading')
        ->assertCount('.im-dialog', 1)
        ->assertPresent(modalSelector().' [class*="sm:max-w-iui-modal-xl"]')
        ->assertPresent(".im-dialog[data-inertiaui-modal-id='{$id}']")
        ->assertNoJavaScriptErrors();
});

it('closes an instant modal when the server responds with a page that is not a modal', function () {
    $page = visit('/stack-api')
        ->click("[data-testid='open-expired']")
        ->assertPresent(modalSelector().' .im-loading');

    waitUntilMissingModal($page)
        ->assertSee('Your session expired, please try again.')
        ->assertPathIs('/stack-api');
});

it('keeps the typed input of a kept local modal, and keeps it hidden and out of reach while it is closed', function () {
    $page = visit('/stack-api')
        ->click("[data-testid='open-filters']")
        ->assertPresent(waitForModalSelector())
        ->fill("[data-testid='filter-search']", 'wade')
        ->click("[data-testid='filters-done']");

    waitUntilMissingModal($page)
        ->assertPresent(".im-dialog[hidden] [data-testid='filter-search']")
        ->assertMissing("[data-testid='filter-search']");

    $closed = $page->script(<<<'JS'
        () => {
            const input = document.querySelector('[data-testid="filter-search"]')
            input.focus()

            return { focused: document.activeElement === input, visible: input.checkVisibility(), value: input.value }
        }
    JS);

    expect($closed)->toBe(['focused' => false, 'visible' => false, 'value' => 'wade']);

    $page->click("[data-testid='open-filters']")
        ->assertPresent(waitForModalSelector())
        ->assertCount('.im-dialog', 1)
        ->assertValue("[data-testid='filter-search']", 'wade')
        ->assertScript("document.activeElement === document.querySelector('[data-testid=\"filter-search\"]')")
        ->assertNoJavaScriptErrors();
});

it('resolves the closed promise of a component opened from code with its result', function () {
    $page = visit('/stack-api')
        ->click("[data-testid='delete-wade']")
        ->assertPresent(waitForModalSelector())
        ->assertSeeIn(modalSelector(), 'Delete Wade Warren?')
        ->assertPresent(modalSelector().' [class*="sm:max-w-iui-modal-sm"]')
        ->click("[data-testid='confirm-delete']");

    waitUntilMissingModal($page)
        ->assertSeeIn("[data-testid='delete-result']", 'deleted')
        ->click("[data-testid='delete-wade']")
        ->assertPresent(waitForModalSelector())
        ->click("[data-testid='cancel-delete']");

    waitUntilMissingModal($page)
        ->assertSeeIn("[data-testid='delete-result']", 'kept')
        ->assertNoJavaScriptErrors();
});
