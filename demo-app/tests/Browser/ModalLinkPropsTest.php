<?php

it('passes the props from the modal link', function (bool $navigate) {
    $page = visit(withNavigate('/props-from-modal-link', $navigate))
        ->waitForText('Prop from ModalLink')
        ->click('Edit User 1')
        ->assertPresent(waitForModalSelector());

    // Escape key does not close the dialog (closeExplicitly is true)
    pressEscape($page);

    // Modal should still be open with all the props applied
    $page->assertPresent('.im-slideover-content')   // Slideover
        ->assertNotPresent('.im-close-button') // No close button
        ->assertAttributeContains('.im-slideover-positioner', 'class', 'justify-start') // Left-aligned
        ->assertAttributeContains('.im-slideover-content', 'class', 'p-8') // The panel's part classes
        ->assertAttributeContains('.im-slideover-content', 'class', 'bg-red-100')
        ->assertAttributeDoesntContain('.im-slideover-content', 'class', 'p-iui-modal-slideover-padding')
        ->assertAttributeContains('.im-slideover-wrapper', 'class', 'sm:max-w-iui-modal-2xl') // Max width
        ->assertNoJavaScriptErrors();
})->with('navigate');
