<?php

use App\Http\Middleware\HandleInertiaRequests;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use InertiaUI\Modal\Testing\PestModalHelpers;
use Pest\Browser\Api\AwaitableWebpage;
use Pest\Browser\Api\Webpage;
use Tests\BrowserTestCase;
use Tests\TestCase;

pest()->extend(TestCase::class)->in('Feature', 'Unit');

pest()->extend(BrowserTestCase::class)
    ->beforeEach(fn () => Carbon::setTestNow('2024-06-01 12:00:00'))
    ->afterEach(fn () => Carbon::setTestNow())
    ->in('Browser');

/**
 * Get the selector of a modal that finished its enter animation.
 */
function waitForModalSelector(int $index = 0): string
{
    return PestModalHelpers::waitForModalSelector($index);
}

/**
 * Get the selector of a modal.
 */
function modalSelector(int $index = 0): string
{
    return PestModalHelpers::modalSelector($index);
}

/**
 * Get the selector of the alert dialog that confirm(), alert(), and guards open.
 */
function alertDialogSelector(int $index = 0): string
{
    return modalSelector($index).'[role="alertdialog"]';
}

/**
 * Get the selector of the close button of a modal.
 */
function closeButtonSelector(int $index = 0): string
{
    return PestModalHelpers::closeButtonSelector($index);
}

/**
 * Get the path with the navigate query string when the modals of the test navigate.
 */
function withNavigate(string $path, bool $navigate): string
{
    if (! $navigate) {
        return $path;
    }

    return "{$path}?navigate=1";
}

/**
 * Get the user at the given offset, or one of its attributes, ordered by ID.
 */
function nthUser(int $offset = 0, ?string $attribute = null): mixed
{
    // Tests that change a user run in parallel, so each of them takes a user at an offset
    // of its own, and the order by ID keeps that offset pointing at the same user while
    // other tests change the names that the users would otherwise be ordered by.
    $user = User::query()->orderBy('id')->offset($offset)->first();

    return $user && $attribute ? $user->{$attribute} : $user;
}

/**
 * Get the first user, or one of its attributes, ordered by ID.
 *
 * @deprecated Use nthUser() with different offsets for tests that modify data
 */
function firstUser(?string $attribute = null): mixed
{
    return nthUser(0, $attribute);
}

/**
 * Wait until the modal is visible and finished its enter animation.
 */
function waitForModal(Webpage|AwaitableWebpage $page, int $index = 0): Webpage|AwaitableWebpage
{
    return $page->assertPresent(waitForModalSelector($index));
}

/**
 * Wait until the modal is removed.
 */
function waitUntilMissingModal(Webpage|AwaitableWebpage $page, int $index = 0): Webpage|AwaitableWebpage
{
    return $page->assertNotPresent(modalSelector($index));
}

/**
 * Click the close button of the modal.
 */
function clickModalCloseButton(Webpage|AwaitableWebpage $page, int $index = 0): Webpage|AwaitableWebpage
{
    return $page->click(closeButtonSelector($index));
}

/**
 * Click outside the content of the modal.
 */
function clickOutsideModal(Webpage|AwaitableWebpage $page, int $index = 0): Webpage|AwaitableWebpage
{
    // A real click in the top-left corner of the dialog, which covers the viewport,
    // so both the pointerdown and the click events land outside the panel.
    $page->page()->locator(modalSelector($index))->click(['position' => ['x' => 5, 'y' => 5]]);

    return $page;
}

/**
 * Try to dismiss the modal by pressing Escape or by clicking outside it.
 */
function dismissModal(Webpage|AwaitableWebpage $page, string $attempt, int $index = 0): Webpage|AwaitableWebpage
{
    if ($attempt === 'escape') {
        return pressEscape($page);
    }

    return clickOutsideModal($page, $index);
}

/**
 * Press the Escape key.
 */
function pressEscape(Webpage|AwaitableWebpage $page): Webpage|AwaitableWebpage
{
    $page->page()->keyDown('Escape');
    $page->page()->keyUp('Escape');

    return $page;
}

/**
 * Change the asset version, like a deploy does, so the next Inertia request gets a full page visit.
 */
function deployNewAssets(): void
{
    app()->instance(HandleInertiaRequests::class, new class extends HandleInertiaRequests
    {
        public function version(Request $request): ?string
        {
            return 'deployed';
        }
    });
}

/**
 * The dataset that runs a test with modals that navigate and with modals that don't.
 */
dataset('navigate', [
    'navigate' => [true],
    'no navigate' => [false],
]);
