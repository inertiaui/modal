<?php

use Pest\Browser\Api\AwaitableWebpage;
use Pest\Browser\Api\Webpage;

/*
 * The layout options, on the local modals of the ModalLayout page: a long
 * profile form with a header and footer that scrolls inside, a team modal
 * with the title and description props, an alert dialog, and a plain modal.
 */

/**
 * Where the parts of the top modal sit in the viewport, once its transitions finished.
 *
 * @return array{viewport: float, container: array{scrollHeight: float, clientHeight: float}, panel: array<string, float>, header: ?array<string, float>, body: ?array<string, float>, footer: ?array<string, float>, field: ?array<string, float>}
 */
function modalLayout(Webpage|AwaitableWebpage $page, string $script = ''): array
{
    return $page->script(<<<JS
        new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
            .then(() => Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => null))))
            .then(() => {
                const dialog = [...document.querySelectorAll('.im-dialog')].pop()
                const body = dialog.querySelector('.im-modal-body, .im-slideover-body')

                {$script}

                const rect = (element) => {
                    if (! element) {
                        return null
                    }

                    const { top, bottom, left, right } = element.getBoundingClientRect()

                    return { top, bottom, left, right, scrollHeight: element.scrollHeight, clientHeight: element.clientHeight }
                }

                return {
                    viewport: window.innerHeight,
                    container: rect(dialog.querySelector('.im-modal-container, .im-slideover-container')),
                    panel: rect(dialog.querySelector('.im-modal-content, .im-slideover-content')),
                    header: rect(dialog.querySelector('.im-modal-header, .im-slideover-header')),
                    body: rect(body),
                    footer: rect(dialog.querySelector('.im-modal-footer, .im-slideover-footer')),
                    field: rect(body?.querySelector('input')),
                }
            })
    JS);
}

/**
 * The text of the elements the aria-describedby of the top dialog points to.
 */
function dialogDescription(Webpage|AwaitableWebpage $page): ?string
{
    return $page->script(<<<'JS'
        (() => {
            const dialog = [...document.querySelectorAll('.im-dialog')].pop()
            const ids = dialog.getAttribute('aria-describedby')

            return ids ? ids.split(' ').map((id) => document.getElementById(id)?.textContent).join(' ') : null
        })()
    JS);
}

it('names and describes the dialog with the title and description props', function () {
    $page = visit('/modal-layout')
        ->click("[data-testid='open-team']")
        ->assertPresent(waitForModalSelector());

    // The browser's accessible name of the dialog, as Playwright computes it from aria-labelledby
    expect($page->page()->getByRole('dialog', ['name' => 'Acme', 'exact' => true])->count())->toBe(1)
        ->and(dialogDescription($page))->toBe('Jane Cooper owns this team, and Wade Warren is a member.');

    $page->assertNoJavaScriptErrors();
});

it('names and describes the dialog with a ModalTitle and ModalDescription in the header', function () {
    $page = visit('/modal-layout')
        ->click("[data-testid='open-profile']")
        ->assertPresent(waitForModalSelector());

    expect($page->page()->getByRole('dialog', ['name' => 'Edit profile', 'exact' => true])->count())->toBe(1)
        ->and(dialogDescription($page))->toBe('Change your contact details and the links on your profile.');

    $page->assertNoJavaScriptErrors();
});

it('renders an alert dialog, named by its title, with focus on its first button', function () {
    $page = visit('/modal-layout')
        ->click("[data-testid='open-delete']")
        ->assertPresent(waitForModalSelector());

    expect($page->page()->getByRole('alertdialog', ['name' => 'Delete your account?', 'exact' => true])->count())->toBe(1)
        ->and($page->page()->getByRole('dialog')->count())->toBe(0)
        ->and(dialogDescription($page))->toBe("All of your data is removed right away. You can't undo this.")
        ->and($page->script('document.activeElement.textContent'))->toBe('Cancel');

    $page->assertNoJavaScriptErrors();
});

it('keeps the header and footer in view while only the body scrolls inside', function () {
    $page = visit('/modal-layout')
        ->click("[data-testid='open-profile']")
        ->assertPresent(waitForModalSelector());

    $layout = modalLayout($page);

    // The panel fits the viewport, the container around it has nothing to scroll, and the body does
    expect($layout['panel']['top'])->toBeGreaterThanOrEqual(0)
        ->and($layout['panel']['bottom'])->toBeLessThanOrEqual($layout['viewport'])
        ->and($layout['container']['scrollHeight'])->toBeLessThanOrEqual($layout['container']['clientHeight'])
        ->and($layout['body']['scrollHeight'])->toBeGreaterThan($layout['body']['clientHeight'] + 200)
        ->and($layout['footer']['bottom'])->toBeLessThanOrEqual($layout['viewport']);

    // The focus ring of a field at the edge of the body fits inside it
    expect($layout['field']['left'] - $layout['body']['left'])->toBeGreaterThanOrEqual(3)
        ->and($layout['body']['right'] - $layout['field']['right'])->toBeGreaterThanOrEqual(3)
        ->and($layout['field']['top'] - $layout['body']['top'])->toBeGreaterThanOrEqual(3);

    $scrolled = modalLayout($page, 'body.scrollTop = body.scrollHeight');

    expect($scrolled['header']['top'])->toEqualWithDelta($layout['header']['top'], 0.5)
        ->and($scrolled['footer']['top'])->toEqualWithDelta($layout['footer']['top'], 0.5)
        ->and($scrolled['field']['top'])->toBeLessThan($scrolled['body']['top']);

    // The Save button in the footer submits the form in the body
    $page->click('Save')
        ->assertSee('Your profile has been saved.');

    waitUntilMissingModal($page);

    $page->assertNoJavaScriptErrors();
});

it('scrolls the whole modal outside, with its footer below the fold', function () {
    $page = visit('/modal-layout')
        ->click("[data-testid='open-profile-outside']")
        ->assertPresent(waitForModalSelector());

    $layout = modalLayout($page);

    expect($layout['footer']['top'])->toBeGreaterThan($layout['viewport'])
        ->and($layout['body']['scrollHeight'])->toBeLessThanOrEqual($layout['body']['clientHeight'])
        ->and($layout['container']['scrollHeight'])->toBeGreaterThan($layout['container']['clientHeight']);

    $page->assertNoJavaScriptErrors();
});

it('scrolls a slideover inside by default, with its footer at the bottom of the screen', function () {
    $page = visit('/modal-layout')
        ->click("[data-testid='open-profile-slideover']")
        ->assertPresent(waitForModalSelector());

    $layout = modalLayout($page);

    expect($layout['panel']['bottom'])->toEqualWithDelta($layout['viewport'], 1)
        ->and($layout['container']['scrollHeight'])->toBeLessThanOrEqual($layout['container']['clientHeight'])
        ->and($layout['body']['scrollHeight'])->toBeGreaterThan($layout['body']['clientHeight'])
        ->and($layout['footer']['bottom'])->toBeLessThanOrEqual($layout['viewport'])
        ->and($layout['footer']['bottom'])->toBeGreaterThan($layout['viewport'] - 40);

    $page->assertNoJavaScriptErrors();
});

it('moves a modal beneath a panel that scrolls inside so its top edge shows above it', function () {
    $page = visit('/modal-layout')
        ->click("[data-testid='open-team']")
        ->assertPresent(waitForModalSelector())
        ->click('Edit profile')
        ->assertPresent(waitForModalSelector(1));

    modalLayout($page);

    [$team, $profile] = $page->script(<<<'JS'
        [...document.querySelectorAll('.im-modal-content')].map((panel) => ({ depth: panel.dataset.stackDepth ?? null, top: panel.getBoundingClientRect().top }))
    JS);

    expect($team['depth'])->toBe('1')
        ->and($profile['depth'])->toBeNull()
        ->and($profile['top'] - $team['top'])->toEqualWithDelta(16, 1);

    $page->assertNoJavaScriptErrors();
});

it('renders a modal without the layout options as before', function () {
    $page = visit('/modal-layout')
        ->click("[data-testid='open-plain']")
        ->assertPresent(waitForModalSelector());

    $markup = $page->script(<<<'JS'
        (() => {
            const dialog = document.querySelector('.im-dialog')
            const panel = dialog.querySelector('.im-modal-content')

            return {
                native: dialog.tagName === 'DIALOG',
                role: dialog.getAttribute('role'),
                labelledBy: dialog.getAttribute('aria-labelledby'),
                describedBy: dialog.getAttribute('aria-describedby'),
                positioner: dialog.querySelector('.im-modal-positioner').className,
                wrapper: dialog.querySelector('.im-modal-wrapper').className,
                panel: panel.className,
                children: [...panel.children].map((child) => child.tagName),
                closeLabel: panel.querySelector('.im-close-button').textContent.trim(),
            }
        })()
    JS);

    expect($markup['role'])->toBe($markup['native'] ? null : 'dialog')
        ->and($markup['labelledBy'])->toBeNull()
        ->and($markup['describedBy'])->toBeNull()
        ->and($markup['positioner'])->toBe('im-modal-positioner flex min-h-full justify-center items-center')
        ->and($markup['wrapper'])->toBe('im-modal-wrapper w-full sm:max-w-iui-modal-lg')
        ->and($markup['panel'])->toBe('im-modal-content relative outline-none rounded-iui-modal border border-iui-modal-border bg-iui-modal-surface p-iui-modal-padding text-iui-modal-foreground shadow-iui-modal')
        ->and($markup['children'])->toBe(['H2', 'P', 'DIV', 'BUTTON'])
        ->and($markup['closeLabel'])->toBe('Close');

    $page->assertNoJavaScriptErrors();
});
