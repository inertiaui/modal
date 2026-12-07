<?php

it('prefetches on mount, firing its callbacks', function () {
    // Visit the page - prefetch="mount" link should trigger prefetching immediately
    $page = visit('/prefetch')
        ->waitForText('Prefetch Test')
        // Wait for the mount prefetch to complete
        ->waitForText('mount-prefetched');

    // Verify the prefetching and prefetched callbacks were fired
    $page->assertSeeIn("[data-testid='log']", 'mount-prefetching')
        ->assertSeeIn("[data-testid='log']", 'mount-prefetched')
        ->assertNoJavaScriptErrors();
});

it('prefetches on hover, firing its callbacks', function () {
    $page = visit('/prefetch')
        ->waitForText('Prefetch Test');

    // Hover over the prefetch-hover link and wait a moment for the 75ms delay
    $page->hover("[data-testid='prefetch-hover']");

    // Wait for the prefetch to complete
    $page->waitForText('prefetched');

    // Verify the prefetching and prefetched callbacks were fired
    $page->assertSeeIn("[data-testid='log']", 'prefetching')
        ->assertSeeIn("[data-testid='log']", 'prefetched');

    // Click to open the modal - it should use the cached response
    $page->click("[data-testid='prefetch-hover']")
        ->assertPresent(waitForModalSelector())
        ->assertSeeIn('.im-modal-content', 'Edit User')
        ->assertNoJavaScriptErrors();
});

it('opens modal after clicking prefetch link', function () {
    $page = visit('/prefetch')
        ->waitForText('Prefetch Test');

    // Click the prefetch-click link - this should prefetch on mousedown then open
    $page->click("[data-testid='prefetch-click']");

    // Wait for modal to open
    $page->assertPresent(waitForModalSelector())
        ->assertSeeIn('.im-modal-content', 'Edit User');

    // The click-success callback should have fired
    $page->assertSeeIn("[data-testid='log']", 'click-success')
        ->assertNoJavaScriptErrors();
});
