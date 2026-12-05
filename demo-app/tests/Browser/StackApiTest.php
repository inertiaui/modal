<?php

use Pest\Browser\Api\AwaitableWebpage;
use Pest\Browser\Api\Webpage;

/*
 * The stack API on the /stack-api page: results from closed modals, closing
 * several modals from the server, guarded unsaved changes, instant modals,
 * kept local modals, and a modal opened from a component.
 */

/**
 * Answer the confirm dialog of guarded modals, and count how often it asks.
 */
function answerConfirm(Webpage|AwaitableWebpage $page, bool $answer): Webpage|AwaitableWebpage
{
    $page->script('() => { window.confirmCount ??= 0; window.confirm = () => (window.confirmCount++, '.($answer ? 'true' : 'false').') }');

    return $page;
}

function confirmCount(Webpage|AwaitableWebpage $page): int
{
    return (int) $page->script('() => window.confirmCount ?? 0');
}

it('returns the result of a nested modal to the modal that opened it, and the result of that modal to the page', function () {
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

it('closes two of three modals from the server, and gives the result to the modal that stays open', function () {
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

it('keeps a guarded modal open on an Inertia visit and on Back while the user cancels, and closes it once they confirm', function () {
    $page = visit('/stack-api')
        ->click("[data-testid='open-draft']")
        ->assertPresent(waitForModalSelector())
        ->assertPathIs('/stack-api/draft');

    answerConfirm($page, false);

    // Without changes, nothing asks
    clickModalCloseButton($page);
    waitUntilMissingModal($page)->assertPathIs('/stack-api');

    expect(confirmCount($page))->toBe(0);

    $page->click("[data-testid='open-draft']")
        ->assertPresent(waitForModalSelector())
        ->fill("[data-testid='draft-title']", 'Release notes')
        ->click("[data-testid='leave']");

    clickModalCloseButton($page);
    $page->back();

    // Give a visit or a history change that wasn't cancelled the time to land
    usleep(500_000);

    expect(confirmCount($page))->toBe(3);

    $page->assertPresent(waitForModalSelector())
        ->assertPathIs('/stack-api/draft')
        ->assertValue("[data-testid='draft-title']", 'Release notes');

    answerConfirm($page, true);
    $page->back();

    waitUntilMissingModal($page)->assertPathIs('/stack-api');

    expect(confirmCount($page))->toBe(4);

    $page->click("[data-testid='open-draft']")
        ->assertPresent(waitForModalSelector())
        ->fill("[data-testid='draft-title']", 'Roadmap')
        ->click("[data-testid='leave']");

    waitUntilMissingModal($page)
        ->assertPathIs('/visit')
        ->assertNoJavaScriptErrors();

    expect(confirmCount($page))->toBe(5);
});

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

it('opens a component from code as a modal, and resolves its closed promise with the result', function () {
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
