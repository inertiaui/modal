<?php

use Pest\Browser\Api\AwaitableWebpage;
use Pest\Browser\Api\Webpage;

/*
 * Swipe to close and bottom sheets, on the Gestures page, on the touch screen
 * of an iPhone. The swipes are touch pointer events with touch moves, which
 * WebKit allows as well, so the same tests run in Chromium and WebKit.
 */

/**
 * Press on an element of the top panel, its header unless given, at a share
 * of its size, move the
 * pointer by the given pixels in steps, and let go. Returns where the top
 * panel was, how far it moved, the backdrop's opacity, the stack depth of the
 * panel beneath, and whether it was swiping, just before the pointer let go.
 *
 * @param  array{0: float, 1: float}  $at
 * @param  array{0: float, 1: float}  $by
 * @return array{rest: array{left: float, top: float, width: float, height: float}, x: float, y: float, swiping: bool, backdrop: ?float, depth: ?string}
 */
function swipeTopPanel(Webpage|AwaitableWebpage $page, array $by, string $on = '.im-modal-header, .im-slideover-header', array $at = [0.5, 0.5], int $steps = 12, int $stepMs = 20, string $pointerType = 'touch'): array
{
    return $page->page()->evaluate(<<<'JS'
        async ({ by, on, at, steps, stepMs, pointerType }) => {
            const settled = () => Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => null)))
            await settled()

            const panels = [...document.querySelectorAll('.im-modal-content, .im-slideover-content')]
            const top = panels.at(-1)
            const element = top.querySelector(on)
            const box = element.getBoundingClientRect()
            const from = { x: box.left + box.width * at[0], y: box.top + box.height * at[1] }
            const rest = top.getBoundingClientRect()
            const target = document.elementFromPoint(from.x, from.y)
            const pointer = (type, x, y) =>
                target.dispatchEvent(new PointerEvent(type, {
                    bubbles: true, cancelable: true, composed: true, pointerId: 7, pointerType, isPrimary: true,
                    clientX: x, clientY: y, button: 0, buttons: type === 'pointerup' ? 0 : 1,
                }))

            pointer('pointerdown', from.x, from.y)

            for (let step = 1; step <= steps; step++) {
                pointer('pointermove', from.x + (by[0] * step) / steps, from.y + (by[1] * step) / steps)

                if (pointerType !== 'mouse' && typeof TouchEvent === 'function') {
                    target.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, cancelable: true }))
                }

                await new Promise((resolve) => setTimeout(resolve, stepMs))
            }

            // Let the stack lay out the last move, unless it's a flick, which lets go at once
            if (stepMs > 0) {
                await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
            }

            const moved = top.getBoundingClientRect()
            const backdrop = document.querySelector('.im-backdrop')
            const during = {
                rest: { left: rest.left, top: rest.top, width: rest.width, height: rest.height },
                x: moved.left - rest.left,
                y: moved.top - rest.top,
                swiping: top.hasAttribute('data-swiping'),
                backdrop: backdrop ? Number(getComputedStyle(backdrop).opacity) : null,
                depth: panels.at(-2)?.style.getPropertyValue('--iui-modal-stack-depth') || null,
            }

            pointer('pointerup', from.x + by[0], from.y + by[1])

            return during
        }
    JS, ['by' => $by, 'on' => $on, 'at' => $at, 'steps' => $steps, 'stepMs' => $stepMs, 'pointerType' => $pointerType]);
}

/**
 * The panels from bottom to top, once their animations finished.
 *
 * @return array<int, array{left: float, top: float, right: float, bottom: float, width: float, height: float, sheet: bool, position: ?string, swiping: bool, transform: string, radius: string, depth: string}>
 */
function gesturePanels(Webpage|AwaitableWebpage $page): array
{
    return $page->script(<<<'JS'
        new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
            .then(() => Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => null))))
            .then(() => [...document.querySelectorAll('.im-modal-content, .im-slideover-content')].map((panel) => {
                const { left, top, right, bottom, width, height } = panel.getBoundingClientRect()

                return {
                    left, top, right, bottom, width, height,
                    sheet: panel.hasAttribute('data-sheet'),
                    position: panel.dataset.position ?? null,
                    swiping: panel.hasAttribute('data-swiping'),
                    transform: panel.parentElement.style.transform,
                    radius: getComputedStyle(panel).borderTopLeftRadius,
                    depth: panel.style.getPropertyValue('--iui-modal-stack-depth'),
                }
            }))
    JS);
}

/**
 * The close and close-prevented events the page logged.
 *
 * @return array<int, string>
 */
function gestureEvents(Webpage|AwaitableWebpage $page): array
{
    return $page->script('window.gestureEvents ?? []');
}

/**
 * The Gestures page on the touch screen of an iPhone 15, which is 390 by 844 pixels.
 */
function gesturesOnPhone(): Webpage|AwaitableWebpage
{
    return visit('/gestures')->on()->iPhone15()->assertSee('Gestures');
}

function openGesture(Webpage|AwaitableWebpage $page, string $testid, int $index = 0): Webpage|AwaitableWebpage
{
    return $page->click("[data-testid='{$testid}']")->assertPresent(waitForModalSelector($index));
}

it('follows a swipe toward the edge of each slideover, fades the backdrop along, and closes with the swipe reason', function (string $testid, array $by) {
    $page = openGesture(gesturesOnPhone(), $testid);
    $size = gesturePanels($page)[0];
    $distance = 0.6 * ($by[0] ? $size['width'] : $size['height']);
    $by = [$by[0] * $distance, $by[1] * $distance];

    // On the header, as the body of a slideover at the top can scroll up
    $during = swipeTopPanel($page, $by);

    expect($during['swiping'])->toBeTrue()
        ->and($during['x'])->toEqualWithDelta($by[0], 1)
        ->and($during['y'])->toEqualWithDelta($by[1], 1)
        ->and($during['backdrop'])->toEqualWithDelta(0.4, 0.02);

    waitUntilMissingModal($page);

    expect(gestureEvents($page))->toBe(['close:swipe']);

    $page->assertNoJavaScriptErrors();
})->with([
    'right' => ['open-right', [1, 0]],
    'left' => ['open-left', [-1, 0]],
    'bottom' => ['open-bottom', [0, 1]],
    'top' => ['open-top', [0, -1]],
]);

it('springs back when let go before the threshold, and closes on a quick flick below it', function () {
    $page = openGesture(gesturesOnPhone(), 'open-right');
    [$rest] = gesturePanels($page);

    $during = swipeTopPanel($page, [0.2 * $rest['width'], 0], steps: 10, stepMs: 30);
    [$after] = gesturePanels($page);

    expect($during['x'])->toEqualWithDelta(0.2 * $rest['width'], 1)
        ->and($after['left'])->toEqualWithDelta($rest['left'], 0.5)
        ->and($after['swiping'])->toBeFalse()
        ->and($after['transform'])->toBe('')
        ->and(gestureEvents($page))->toBe([]);

    // 20% of its width again, in three quick moves
    swipeTopPanel($page, [0.2 * $rest['width'], 0], steps: 3, stepMs: 0);
    waitUntilMissingModal($page);

    expect(gestureEvents($page))->toBe(['close:swipe']);

    $page->assertNoJavaScriptErrors();
});

it('leaves a mouse drag, a move toward another side, fields, and content that can still scroll alone', function () {
    $page = openGesture(gesturesOnPhone(), 'open-right');
    [$rest] = gesturePanels($page);
    $far = 0.6 * $rest['width'];

    $moves = [
        'a mouse' => swipeTopPanel($page, [$far, 0], pointerType: 'mouse'),
        'a move toward the start' => swipeTopPanel($page, [-$far, 0]),
        'a move down' => swipeTopPanel($page, [10, 200]),
        'a field' => swipeTopPanel($page, [$far, 0], on: 'input'),
    ];

    // The tags scroll back toward the start as the pointer moves toward the edge
    $page->script("document.querySelector('[data-testid=tags]').scrollLeft = 120");

    $moves['a strip that can scroll'] = swipeTopPanel($page, [$far, 0], on: '[data-testid=tags]');

    foreach ($moves as $move => $during) {
        expect([$move, $during['swiping'], abs($during['x']) < 0.5])->toBe([$move, false, true]);
    }

    expect(gesturePanels($page)[0]['left'])->toEqualWithDelta($rest['left'], 0.5)
        ->and(gestureEvents($page))->toBe([]);

    // Once the strip is at its start, the swipe takes over
    $page->script("document.querySelector('[data-testid=tags]').scrollLeft = 0");
    swipeTopPanel($page, [$far, 0], on: '[data-testid=tags]');
    waitUntilMissingModal($page);

    expect(gestureEvents($page))->toBe(['close:swipe']);

    $page->assertNoJavaScriptErrors();
});

it('springs back and emits close-prevented when closeExplicitly or beforeClose keeps it open, and stays put without swipeToClose', function (string $testid, array $events) {
    $page = openGesture(gesturesOnPhone(), $testid);
    [$rest] = gesturePanels($page);

    $during = swipeTopPanel($page, [0.6 * $rest['width'], 0]);
    [$after] = gesturePanels($page);

    expect($during['x'])->toEqualWithDelta($events ? 0.6 * $rest['width'] : 0, 1)
        ->and($after['left'])->toEqualWithDelta($rest['left'], 0.5)
        ->and($after['transform'])->toBe('')
        ->and(gestureEvents($page))->toBe($events);

    $page->assertPresent(waitForModalSelector())->assertNoJavaScriptErrors();
})->with([
    'closeExplicitly' => ['open-explicit', ['prevented:swipe:closeExplicitly']],
    'beforeClose' => ['open-kept', ['prevented:swipe:beforeClose']],
    'swipeToClose off' => ['open-no-swipe', []],
]);

it('moves the slideover beneath back along with the swipe of the one on top', function () {
    $page = openGesture(gesturesOnPhone(), 'open-right');
    [$alone] = gesturePanels($page);

    $page->click('Open details')->assertPresent(waitForModalSelector(1));

    [$beneath, $top] = gesturePanels($page);

    $during = swipeTopPanel($page, [0.75 * $top['width'], 0]);

    // At three quarters of the way out, the panel beneath is a quarter of a step back from where it was alone
    expect($beneath['depth'])->toBe('1')
        ->and($beneath['left'])->toBeLessThan($alone['left'] - 1)
        ->and((float) $during['depth'])->toEqualWithDelta(0.25, 0.02);

    waitUntilMissingModal($page, 1);

    [$after] = gesturePanels($page);

    expect($after['left'])->toEqualWithDelta($alone['left'], 0.5)
        ->and($after['depth'])->toBe('0')
        ->and(gestureEvents($page))->toBe([]);

    $page->assertPresent(waitForModalSelector())->assertNoJavaScriptErrors();
});

it('shows a bottom sheet on a phone, with its body scrolling inside, and closes it with a swipe down', function () {
    $page = openGesture(gesturesOnPhone(), 'open-sheet');
    [$sheet] = gesturePanels($page);
    $layout = $page->script(<<<'JS'
        (() => {
            const panel = document.querySelector('.im-modal-content')
            const body = panel.querySelector('.im-modal-body')
            const handle = panel.querySelector('.im-sheet-handle')?.getBoundingClientRect()
            const box = panel.getBoundingClientRect()

            return {
                screen: { width: innerWidth, height: innerHeight },
                body: { scrollHeight: body.scrollHeight, clientHeight: body.clientHeight },
                handle: handle && { top: handle.top - box.top, center: handle.left + handle.width / 2 - (box.left + box.width / 2), width: handle.width },
                bottomRadius: getComputedStyle(panel).borderBottomLeftRadius,
            }
        })()
    JS);

    expect([$sheet['sheet'], $sheet['position']])->toBe([true, 'bottom'])
        ->and($sheet['left'])->toEqualWithDelta(0, 0.5)
        ->and($sheet['width'])->toEqualWithDelta($layout['screen']['width'], 0.5)
        ->and($sheet['bottom'])->toEqualWithDelta($layout['screen']['height'], 0.5)
        // The max height token is 85dvh
        ->and($sheet['height'])->toEqualWithDelta(0.85 * $layout['screen']['height'], 1)
        ->and($sheet['radius'])->toBe('10px')
        ->and($layout['bottomRadius'])->toBe('0px')
        ->and($layout['handle']['top'])->toBeGreaterThan(0)->toBeLessThan(16)
        ->and($layout['handle']['center'])->toEqualWithDelta(0, 0.5)
        ->and($layout['handle']['width'])->toEqualWithDelta(40, 0.5)
        ->and($layout['body']['scrollHeight'])->toBeGreaterThan($layout['body']['clientHeight']);

    // With its body scrolled down, a move down scrolls it back instead
    $page->script("document.querySelector('.im-modal-body').scrollTop = 200");

    $scrolled = swipeTopPanel($page, [0, 200], on: '.im-modal-body');

    expect([$scrolled['swiping'], abs($scrolled['y']) < 0.5])->toBe([false, true]);

    $page->script("document.querySelector('.im-modal-body').scrollTop = 0");

    $during = swipeTopPanel($page, [0, 0.5 * $sheet['height']], on: '.im-modal-body');

    expect($during['y'])->toEqualWithDelta(0.5 * $sheet['height'], 1)
        ->and($during['backdrop'])->toEqualWithDelta(0.5, 0.02);

    waitUntilMissingModal($page);

    expect(gestureEvents($page))->toBe(['close:swipe']);

    $page->assertNoJavaScriptErrors();
});

it('turns a sheet into a dialog or slideover and back as the screen changes while it is open', function () {
    $page = openGesture(gesturesOnPhone(), 'open-sheet');
    [$single] = gesturePanels($page);

    $page->click('Open another sheet')->assertPresent(waitForModalSelector(1));

    $resize = function (int $width) use ($page): array {
        $page->page()->setViewportSize($width, 844);

        return gesturePanels($page);
    };

    $phone = $resize(390);
    $wide = $resize(1024);
    $back = $resize(390);

    expect(array_column($phone, 'sheet'))->toBe([true, true])
        ->and(array_column($wide, 'sheet'))->toBe([false, false])
        ->and(array_column($wide, 'position'))->toBe(['center', 'center'])
        ->and($wide[1]['bottom'])->toBeLessThan(844)
        ->and(array_column($back, 'sheet'))->toBe([true, true])
        ->and($back[1]['bottom'])->toEqualWithDelta(844, 0.5)
        // The sheet beneath moves up, like a slideover at the bottom beneath another
        ->and($back[0]['depth'])->toBe('1')
        ->and($back[0]['top'])->toBeLessThan($single['top'] - 1);

    $during = swipeTopPanel($page, [0, 0.5 * $back[1]['height']]);

    expect((float) $during['depth'])->toEqualWithDelta(0.5, 0.02);

    waitUntilMissingModal($page, 1);

    expect(gesturePanels($page)[0]['bottom'])->toEqualWithDelta(844, 0.5)
        ->and(gestureEvents($page))->toBe([]);

    $page->assertPresent(waitForModalSelector())->assertNoJavaScriptErrors();
});

it('shows a slideover as a sheet below its breakpoint, and lets fullscreen win below its own', function () {
    $page = openGesture(gesturesOnPhone(), 'open-slideover-sheet');
    [$sheet] = gesturePanels($page);

    $page->page()->setViewportSize(1024, 844);

    [$slideover] = gesturePanels($page);

    $page->page()->setViewportSize(390, 844);

    [$back] = gesturePanels($page);

    expect([$sheet['sheet'], $sheet['position']])->toBe([true, 'bottom'])
        ->and([$slideover['sheet'], $slideover['position']])->toBe([false, 'right'])
        ->and($slideover['right'])->toEqualWithDelta(1024, 0.5)
        ->and([$back['sheet'], $back['position']])->toBe([true, 'bottom'])
        ->and($back['top'])->toEqualWithDelta($sheet['top'], 0.5);

    swipeTopPanel($page, [0, 0.6 * $sheet['height']]);
    waitUntilMissingModal($page);

    expect(gestureEvents($page))->toBe(['close:swipe']);

    // Fullscreen below sm, which is 640px, and a sheet from there up to md
    openGesture($page, 'open-fullscreen-sheet');

    [$fills] = gesturePanels($page);

    $page->page()->setViewportSize(700, 844);

    [$between] = gesturePanels($page);

    expect([$fills['sheet'], $fills['radius']])->toBe([false, '0px'])
        ->and($fills['top'])->toEqualWithDelta(0, 0.5)
        ->and($between['sheet'])->toBeTrue()
        ->and($between['width'])->toEqualWithDelta(700, 0.5)
        ->and($between['bottom'])->toEqualWithDelta(844, 0.5);

    $page->assertNoJavaScriptErrors();
});
