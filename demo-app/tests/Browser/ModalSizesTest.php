<?php

use Pest\Browser\Api\AwaitableWebpage;
use Pest\Browser\Api\Webpage;

/*
 * The sizes, positions, and motion, on the local modals of the ModalSizes
 * page: a bottom slideover with filters that opens a taller one and a
 * confirm modal, a top slideover, a fullscreen editor that scrolls inside,
 * an invite modal, and a report at the full width.
 */

/**
 * Where the panels sit in the screen, the dialog of the top modal, once their transitions finished.
 *
 * @return array{screen: array<string, float>, panels: array<int, array<string, mixed>>, body: ?array<string, float>, footer: ?array<string, float>, container: array<string, float>}
 */
function sizedPanels(Webpage|AwaitableWebpage $page): array
{
    return $page->script(<<<'JS'
        new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
            .then(() => Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => null))))
            .then(() => {
                const dialog = [...document.querySelectorAll('.im-dialog')].pop()
                const rect = (element) => {
                    if (! element) {
                        return null
                    }

                    const { top, bottom, left, right } = element.getBoundingClientRect()

                    return { top, bottom, left, right, scrollHeight: element.scrollHeight, clientHeight: element.clientHeight }
                }

                return {
                    screen: rect(dialog),
                    container: rect(dialog.querySelector('.im-modal-container, .im-slideover-container')),
                    body: rect(dialog.querySelector('.im-modal-body, .im-slideover-body')),
                    footer: rect(dialog.querySelector('.im-modal-footer, .im-slideover-footer')),
                    panels: [...document.querySelectorAll('.im-modal-content, .im-slideover-content')].map((panel) => {
                        const style = getComputedStyle(panel)

                        return {
                            ...rect(panel),
                            depth: panel.dataset.stackDepth ?? null,
                            radius: style.borderTopLeftRadius,
                            borders: [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth],
                            // Tailwind's shadow-none leaves transparent shadows
                            shadow: style.boxShadow.split(/,(?![^(]*\))/).some((shadow) => !shadow.trim().startsWith('rgba(0, 0, 0, 0)') && shadow.trim() !== 'none'),
                        }
                    }),
                }
            })
    JS);
}

/**
 * The duration and easing of the enter animation of the top modal, read while it plays.
 *
 * @return array{duration: float, easing: string}
 */
function enterAnimation(Webpage|AwaitableWebpage $page): array
{
    return $page->script(<<<'JS'
        new Promise((resolve) => {
            const read = () => {
                const wrapper = [...document.querySelectorAll('.im-modal-wrapper, .im-slideover-wrapper')].pop()
                const [animation] = wrapper?.getAnimations() ?? []

                if (! animation) {
                    return requestAnimationFrame(read)
                }

                const { duration, easing } = animation.effect.getTiming()

                resolve({ duration, easing })
            }

            read()
        })
    JS);
}

/**
 * Record the panel of a slideover while it enters: how far it is from its
 * final position, toward its edge, and the scroll offsets around it. On a
 * timer, as headless WebKit runs few animation frames.
 *
 * @return array<int, array{distance: float, scroll: float}>
 */
function slideoverEntrance(Webpage|AwaitableWebpage $page, int $index, callable $open): array
{
    $page->script(<<<JS
        window.entranceFrames = []

        const timer = setInterval(() => {
            const dialog = document.querySelector('.im-slideover-dialog[data-inertiaui-modal-index="{$index}"]')
            const panel = dialog?.querySelector('.im-slideover-content')

            if (panel) {
                const { left, top } = panel.getBoundingClientRect()
                const scrollers = [dialog, ...dialog.querySelectorAll('.im-slideover-container, .im-slideover-positioner')]

                window.entranceFrames.push({
                    position: panel.dataset.position,
                    left,
                    top,
                    scroll: scrollers.reduce((total, element) => total + element.scrollLeft + element.scrollTop, 0),
                })

                if (panel.dataset.inertiauiModalEntered === 'true') {
                    clearInterval(timer)
                }
            }
        }, 10)
    JS);

    $open();
    $page->assertPresent(waitForModalSelector($index));

    $frames = $page->script('window.entranceFrames');

    // Where the panel ends up, once its wrapper plays no animation anymore
    $final = $page->script(<<<JS
        new Promise((resolve) => {
            const settle = () => {
                const dialog = document.querySelector('.im-slideover-dialog[data-inertiaui-modal-index="{$index}"]')

                if (dialog.querySelector('.im-slideover-wrapper').getAnimations().length) {
                    return setTimeout(settle, 10)
                }

                const { left, top } = dialog.querySelector('.im-slideover-content').getBoundingClientRect()

                resolve({ left, top })
            }

            settle()
        })
    JS);

    return array_map(fn (array $frame): array => [
        'distance' => match ($frame['position']) {
            'left' => $final['left'] - $frame['left'],
            'top' => $final['top'] - $frame['top'],
            'bottom' => $frame['top'] - $final['top'],
            default => $frame['left'] - $final['left'],
        },
        'scroll' => $frame['scroll'],
    ], $frames);
}

it('slides a slideover in from its edge, without scrolling the screen around it, also when focus moves into it', function (string $url, string $open, ?string $stacked) {
    $page = visit($url)->assertPresent("[data-testid='{$open}']");

    if ($stacked) {
        $page->click("[data-testid='{$open}']")->assertPresent(waitForModalSelector());
    }

    $frames = slideoverEntrance($page, $stacked ? 1 : 0, fn () => $page->click($stacked ?? "[data-testid='{$open}']"));

    // It starts out at its edge, instead of showing at its final position first
    expect(count($frames))->toBeGreaterThan(3)
        ->and($frames[0]['distance'])->toBeGreaterThan(100);

    // And never drifts past its final position, as nothing around it scrolls
    foreach ($frames as $frame) {
        expect($frame['scroll'])->toBe(0)
            ->and($frame['distance'])->toBeGreaterThan(-1);
    }

    $page->assertNoJavaScriptErrors();
})->with([
    'right' => ['/stack-styles', 'open-slideover-cascade', null],
    'right, stacked' => ['/stack-styles', 'open-slideover-cascade', 'Invite member'],
    'left' => ['/modal-sizes', 'open-left', null],
    'top' => ['/modal-sizes', 'open-top', null],
    'bottom' => ['/modal-sizes', 'open-bottom', null],
    'bottom, stacked' => ['/modal-sizes', 'open-bottom', 'More filters'],
]);

it('opens a slideover at the bottom across the screen, with its height from its content and a border on its top edge', function () {
    $page = visit('/modal-sizes')
        ->click("[data-testid='open-bottom']")
        ->assertPresent(waitForModalSelector())
        ->assertSee('Narrow down the products in this list.');

    ['screen' => $screen, 'panels' => [$panel], 'container' => $container] = sizedPanels($page);

    expect($panel['bottom'])->toEqualWithDelta($screen['bottom'], 1)
        ->and($panel['left'])->toEqualWithDelta($screen['left'], 1)
        ->and($panel['right'])->toEqualWithDelta($screen['right'], 1)
        ->and($panel['top'])->toBeGreaterThan($screen['bottom'] / 2)
        ->and($panel['borders'])->toBe(['1px', '0px', '0px', '0px'])
        ->and($panel['radius'])->toBe('0px')
        ->and($container['scrollHeight'])->toBeLessThanOrEqual($container['clientHeight']);

    pressEscape($page);
    waitUntilMissingModal($page);

    $page->assertNoJavaScriptErrors();
});

it('opens a slideover at the top across the screen, with a border on its bottom edge', function () {
    $page = visit('/modal-sizes')
        ->click("[data-testid='open-top']")
        ->assertPresent(waitForModalSelector())
        ->assertSee("What's new");

    ['screen' => $screen, 'panels' => [$panel]] = sizedPanels($page);

    expect($panel['top'])->toEqualWithDelta($screen['top'], 1)
        ->and($panel['left'])->toEqualWithDelta($screen['left'], 1)
        ->and($panel['right'])->toEqualWithDelta($screen['right'], 1)
        ->and($panel['bottom'])->toBeLessThan($screen['bottom'] / 2)
        ->and($panel['borders'])->toBe(['0px', '0px', '1px', '0px']);

    $page->assertNoJavaScriptErrors();
});

it('moves a slideover at the bottom up beneath a taller one, which stops at the max height and scrolls its body', function () {
    $page = visit('/modal-sizes')->assertSee('Modal Sizes');

    $page->page()->setViewportSize(1024, 600);
    $page->click("[data-testid='open-bottom']")
        ->assertPresent(waitForModalSelector());

    ['panels' => [$alone]] = sizedPanels($page);

    $page->click('More filters')->assertPresent(waitForModalSelector(1));

    ['screen' => $screen, 'panels' => [$filters, $advanced], 'body' => $body, 'footer' => $footer] = sizedPanels($page);

    // The taller slideover stops at 80vh, and only its body scrolls, with the footer at the bottom of the screen
    expect($advanced['bottom'])->toEqualWithDelta($screen['bottom'], 1)
        ->and($advanced['bottom'] - $advanced['top'])->toEqualWithDelta(0.8 * $screen['bottom'], 1)
        ->and($body['scrollHeight'])->toBeGreaterThan($body['clientHeight'])
        ->and($footer['bottom'])->toBeLessThanOrEqual($screen['bottom']);

    // The slideover beneath moves up until its top edge shows above the one in front
    expect($filters['depth'])->toBe('1')
        ->and($advanced['depth'])->toBeNull()
        ->and($advanced['top'] - $filters['top'])->toEqualWithDelta(16, 1)
        ->and($filters['bottom'])->toBeLessThan($screen['bottom'] - 100);

    $page->click('Done');
    waitUntilMissingModal($page, 1);

    ['panels' => [$filters]] = sizedPanels($page);

    expect($filters['depth'])->toBeNull()
        ->and($filters['top'])->toEqualWithDelta($alone['top'], 1);

    // A modal in front moves it up by the peek alone, as its edge already shows beside the modal
    $page->click('Reset filters')->assertPresent(waitForModalSelector(1));

    ['panels' => [$filters]] = sizedPanels($page);

    expect($filters['depth'])->toBe('1')
        ->and($alone['top'] - $filters['top'])->toEqualWithDelta(16, 1);

    $page->assertNoJavaScriptErrors();
});

it('fills the screen with a fullscreen modal, without margin, radius, or border, and scrolls its body inside', function () {
    $page = visit('/modal-sizes')
        ->click("[data-testid='open-fullscreen']")
        ->assertPresent(waitForModalSelector());

    ['screen' => $screen, 'panels' => [$panel], 'body' => $body, 'footer' => $footer, 'container' => $container] = sizedPanels($page);

    expect([$panel['top'], $panel['right'], $panel['bottom'], $panel['left']])
        ->toEqualWithDelta([$screen['top'], $screen['right'], $screen['bottom'], $screen['left']], 1)
        ->and($panel['radius'])->toBe('0px')
        ->and($panel['borders'])->toBe(['0px', '0px', '0px', '0px'])
        ->and($panel['shadow'])->toBeFalse()
        ->and($container['scrollHeight'])->toBeLessThanOrEqual($container['clientHeight'])
        ->and($body['scrollHeight'])->toBeGreaterThan($body['clientHeight'])
        ->and($footer['bottom'])->toEqualWithDelta($screen['bottom'] - 24, 1);

    $page->assertNoJavaScriptErrors();
});

it('fills the screen below the breakpoint of fullscreenBelow, and turns back into a dialog above it', function () {
    $page = visit('/modal-sizes')
        ->click("[data-testid='open-fullscreen-below']")
        ->assertPresent(waitForModalSelector());

    $resize = function (int $width) use ($page): array {
        $page->page()->setViewportSize($width, 720);

        return sizedPanels($page);
    };

    // Whether the panel covers the screen, and its radius and border
    $fills = fn (array $layout): array => [
        collect(['top', 'right', 'bottom', 'left'])->every(fn (string $edge) => abs($layout['panels'][0][$edge] - $layout['screen'][$edge]) < 1),
        $layout['panels'][0]['radius'],
        $layout['panels'][0]['borders'][0],
    ];

    // Tailwind's md breakpoint is 48rem, so 767px is below it and 768px isn't
    expect($fills($resize(1280)))->toBe([false, '10px', '1px'])
        ->and($fills($resize(767)))->toBe([true, '0px', '0px'])
        ->and($fills($resize(600)))->toBe([true, '0px', '0px'])
        ->and($fills($resize(768)))->toBe([false, '10px', '1px']);

    $page->assertNoJavaScriptErrors();
});

it('spans the width of the screen, minus the margin around a modal, at the full max width', function () {
    $page = visit('/modal-sizes')
        ->click("[data-testid='open-full-width']")
        ->assertPresent(waitForModalSelector());

    ['screen' => $screen, 'panels' => [$panel]] = sizedPanels($page);

    expect($panel['left'] - $screen['left'])->toEqualWithDelta(16, 1)
        ->and($screen['right'] - $panel['right'])->toEqualWithDelta(16, 1)
        ->and($panel['radius'])->toBe('10px');

    $page->assertNoJavaScriptErrors();
});

it('emits after-enter once the enter animation finished, and only once', function () {
    $page = visit('/modal-sizes')->assertSee('Modal Sizes');
    $openedAt = $page->script('performance.now()');

    $page->click("[data-testid='open-entered']");
    waitForModal($page);
    sizedPanels($page);

    // The modal animates in over 200ms by default
    expect($page->script('window.afterEnterTimes.length'))->toBe(1)
        ->and($page->script('window.afterEnterTimes[0]') - $openedAt)->toBeGreaterThanOrEqual(200);

    $page->click('Cancel');
    waitUntilMissingModal($page);

    $page->assertSeeIn("[data-testid='entered-count']", '1');

    // Each modal it opens enters once
    $page->click("[data-testid='open-entered']");
    waitForModal($page);
    sizedPanels($page);

    $page->assertSeeIn("[data-testid='entered-count']", '2')
        ->assertNoJavaScriptErrors();
});

it('plays the animations with the durations and easing of the motion tokens', function () {
    $page = visit('/modal-sizes')->assertSee('Modal Sizes');

    $page->page()->addStyleTag(':root { --iui-modal-duration: 0.9s; --iui-modal-easing: linear; --iui-modal-slideover-duration-in: 700ms }');

    $openedAt = $page->script('performance.now()');

    $page->click("[data-testid='open-entered']");

    $modal = enterAnimation($page);

    waitForModal($page);
    sizedPanels($page);

    expect($modal)->toBe(['duration' => 900, 'easing' => 'linear'])
        ->and($page->script('window.afterEnterTimes[0]') - $openedAt)->toBeGreaterThanOrEqual(900);

    $page->click('Cancel');
    waitUntilMissingModal($page);

    $page->click("[data-testid='open-bottom']");

    expect(enterAnimation($page))->toBe(['duration' => 700, 'easing' => 'cubic-bezier(0.32, 0.72, 0, 1)']);

    $page->assertNoJavaScriptErrors();
});

it('marks the panel and the backdrop open, and closed while they leave', function () {
    $page = visit('/modal-sizes')->assertSee('Modal Sizes');

    $page->page()->addStyleTag(':root { --iui-modal-duration: 2s; --iui-modal-backdrop-duration: 2s }');

    $page->click("[data-testid='open-full-width']")->assertPresent(waitForModalSelector());

    // The states of the panel and the backdrop, a few frames later
    $states = fn (): array => $page->script(<<<'JS'
        new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
            .then(() => [document.querySelector('.im-modal-content')?.dataset.state, document.querySelector('.im-backdrop')?.dataset.state])
    JS);

    expect($states())->toBe(['open', 'open']);

    clickModalCloseButton($page);

    expect($states())->toBe(['closed', 'closed']);

    waitUntilMissingModal($page);

    $page->assertNoJavaScriptErrors();
});
