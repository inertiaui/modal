<?php

use Pest\Browser\Api\AwaitableWebpage;
use Pest\Browser\Api\Webpage;

/*
 * The stack styles, on the local modals of the StackStyles page: a team modal,
 * an invite modal as wide as the team modal and taller, a role modal on top of
 * that, and a narrow confirm modal.
 */

/**
 * The panels of the modals from bottom to top, once their transitions finished.
 *
 * @return array<int, array{depth: ?string, top: float, left: float, scale: string, opacity: string, filter: string}>
 */
function stackedPanels(Webpage|AwaitableWebpage $page): array
{
    return $page->script(<<<'JS'
        new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
            .then(() => Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => null))))
            .then(() => [...document.querySelectorAll('.im-modal-content, .im-slideover-content')].map((panel) => {
                const rect = panel.getBoundingClientRect()
                const style = getComputedStyle(panel)

                return { depth: panel.dataset.stackDepth ?? null, top: rect.top, left: rect.left, scale: style.scale, opacity: style.opacity, filter: style.filter }
            }))
    JS);
}

it('moves the modals beneath up so their top edge shows above the modal in front', function () {
    $page = visit('/stack-styles')
        ->click("[data-testid='open-modal-cascade']")
        ->assertPresent(waitForModalSelector());

    $alone = stackedPanels($page)[0];

    $page->click('Invite member')->assertPresent(waitForModalSelector(1));

    [$team, $invite] = stackedPanels($page);

    // The taller invite modal would cover the team modal without the measured offset
    expect($team['depth'])->toBe('1')
        ->and($team['scale'])->toBe('0.95')
        ->and($invite['depth'])->toBeNull()
        ->and($invite['top'] - $team['top'])->toEqualWithDelta(16, 1);

    $page->click('Choose role')->assertPresent(waitForModalSelector(2));

    [$team, $invite, $role] = stackedPanels($page);

    expect([$team['depth'], $invite['depth'], $role['depth']])->toBe(['2', '1', null])
        ->and($team['scale'])->toBe('0.9')
        ->and($invite['top'] - $team['top'])->toBeGreaterThanOrEqual(15)
        ->and($role['top'] - $invite['top'])->toBeGreaterThanOrEqual(15);

    $page->click('Select');
    waitUntilMissingModal($page, 2);
    $page->click('Cancel');
    waitUntilMissingModal($page, 1);

    [$team] = stackedPanels($page);

    expect($team['depth'])->toBeNull()
        ->and($team['scale'])->toBe('none')
        ->and($team['top'])->toEqualWithDelta($alone['top'], 1);

    $page->assertNoJavaScriptErrors();
});

it('moves a slideover beneath another away from its inner edge', function () {
    $page = visit('/stack-styles')
        ->click("[data-testid='open-slideover-cascade']")
        ->assertPresent(waitForModalSelector());

    $alone = stackedPanels($page)[0];

    $page->click('Invite member')->assertPresent(waitForModalSelector(1));

    [$team, $invite] = stackedPanels($page);

    expect($team['depth'])->toBe('1')
        ->and($invite['left'] - $team['left'])->toEqualWithDelta(16, 1);

    $page->click('Cancel');
    waitUntilMissingModal($page, 1);

    // A confirm modal over the slideover moves it by the peek alone
    $page->click('Remove Wade')->assertPresent(waitForModalSelector(1));

    [$team] = stackedPanels($page);

    expect($team['depth'])->toBe('1')
        ->and($alone['left'] - $team['left'])->toEqualWithDelta(16, 1);

    $page->assertNoJavaScriptErrors();
});

it('moves a dimmed modal back without shrinking it, so its top edge shows above the modal in front', function (string $type, string $side) {
    $page = visit('/stack-styles')
        ->click("[data-testid='open-{$type}-dim']")
        ->assertPresent(waitForModalSelector())
        ->click('Invite member')
        ->assertPresent(waitForModalSelector(1));

    [$team, $invite] = stackedPanels($page);

    // The invite modal is as wide as the team modal and taller, so without the move it would cover it
    expect($team['depth'])->toBe('1')
        ->and($team['scale'])->toBe('none')
        ->and($team['filter'])->toBe('brightness(0.5)')
        ->and($invite[$side] - $team[$side])->toEqualWithDelta(16, 1);

    $page->assertNoJavaScriptErrors();
})->with([
    'modal' => ['modal', 'top'],
    'slideover' => ['slideover', 'left'],
]);

it('dims, hides, or blurs the modal beneath with the other stack styles', function (string $style, string $property, string $value) {
    $page = visit('/stack-styles')
        ->click("[data-testid='open-modal-{$style}']")
        ->assertPresent(waitForModalSelector())
        ->click('Invite member')
        ->assertPresent(waitForModalSelector(1));

    [$team, $invite] = stackedPanels($page);

    expect($team[$property])->toBe($value)
        ->and($team['scale'])->toBe('none')
        ->and($invite[$property])->not->toBe($value);

    $page->click('Cancel');
    waitUntilMissingModal($page, 1);

    expect(stackedPanels($page)[0][$property])->not->toBe($value);

    $page->assertNoJavaScriptErrors();
})->with([
    'dim' => ['dim', 'filter', 'brightness(0.5)'],
    'hide' => ['hide', 'opacity', '0'],
    'blur' => ['blur', 'filter', 'blur(4px)'],
]);
