<?php

/*
 * confirm(), alert(), and the confirm prop of ModalLink on the /confirm page.
 * Guards ask with the same dialog, as StackApiTest shows.
 */

it('asks in a destructive alert dialog that focuses Cancel, and resolves to false on Cancel, Escape, and a click outside', function () {
    $page = visit('/confirm')
        ->click("[data-testid='delete-user']")
        ->assertPresent(waitForModalSelector())
        ->assertPresent(alertDialogSelector())
        ->assertSeeIn(modalSelector().' .im-modal-title', 'Delete Wade Warren?')
        ->assertSeeIn(modalSelector().' .im-modal-description', 'This permanently deletes the user and their posts.')
        ->assertScript("document.getElementById(document.querySelector('.im-dialog').getAttribute('aria-labelledby')).textContent === 'Delete Wade Warren?'")
        ->assertScript("document.activeElement.textContent.trim() === 'Cancel'")
        ->assertPresent(modalSelector().' .im-alert-dialog-action.bg-iui-modal-destructive')
        ->assertNotPresent(closeButtonSelector())
        ->click(modalSelector().' .im-alert-dialog-cancel');

    waitUntilMissingModal($page)
        ->assertSeeIn("[data-testid='result']", 'kept')
        ->click("[data-testid='delete-user']")
        ->assertPresent(waitForModalSelector())
        ->assertSeeIn("[data-testid='result']", 'asking');

    pressEscape($page);

    waitUntilMissingModal($page)
        ->assertSeeIn("[data-testid='result']", 'kept')
        ->click("[data-testid='delete-user']")
        ->assertPresent(waitForModalSelector())
        ->assertSeeIn("[data-testid='result']", 'asking');

    clickOutsideModal($page);

    waitUntilMissingModal($page)
        ->assertSeeIn("[data-testid='result']", 'kept')
        ->click("[data-testid='delete-user']")
        ->assertPresent(waitForModalSelector())
        ->click(modalSelector().' .im-alert-dialog-action');

    waitUntilMissingModal($page)
        ->assertSeeIn("[data-testid='result']", 'deleted')
        ->assertNoJavaScriptErrors();
});

it('asks with a title alone, using the default buttons', function () {
    $page = visit('/confirm')
        ->click("[data-testid='archive-project']")
        ->assertPresent(waitForModalSelector())
        ->assertSeeIn(modalSelector().' .im-modal-title', 'Archive the project?')
        ->assertNotPresent(modalSelector().' .im-modal-description')
        ->assertScript("[...document.querySelectorAll('.im-dialog button')].map((button) => button.textContent.trim()).join() === 'Cancel,Confirm'")
        ->assertPresent(modalSelector().' .im-alert-dialog-action.bg-iui-modal-foreground')
        ->click(modalSelector().' .im-alert-dialog-action');

    waitUntilMissingModal($page)
        ->assertSeeIn("[data-testid='result']", 'archived')
        ->assertNoJavaScriptErrors();
});

it('shows an alert with its button alone', function () {
    $page = visit('/confirm')
        ->click("[data-testid='export-users']")
        ->assertPresent(waitForModalSelector())
        ->assertPresent(alertDialogSelector())
        ->assertSeeIn(modalSelector().' .im-modal-title', 'Export started')
        ->assertCount(modalSelector().' button', 1)
        ->assertScript("document.activeElement.textContent.trim() === 'OK'")
        ->assertSeeIn("[data-testid='result']", 'asking')
        ->click(modalSelector().' .im-alert-dialog-action');

    waitUntilMissingModal($page)
        ->assertSeeIn("[data-testid='result']", 'alert dismissed')
        ->assertNoJavaScriptErrors();
});

it('opens the modal of a ModalLink with confirm only once the user confirms', function () {
    $page = visit('/confirm')
        ->click("[data-testid='invite']")
        ->assertPresent(waitForModalSelector())
        ->assertPresent(alertDialogSelector())
        ->assertSeeIn(modalSelector().' .im-modal-title', 'Invite Wade Warren?')
        ->click(modalSelector().' .im-alert-dialog-cancel');

    waitUntilMissingModal($page)
        ->assertNotPresent("[data-testid='invite-sent']")
        ->click("[data-testid='invite']")
        ->assertPresent(waitForModalSelector())
        ->assertSeeIn(modalSelector().' .im-alert-dialog-action', 'Continue')
        ->click(modalSelector().' .im-alert-dialog-action')
        ->assertNotPresent('[role="alertdialog"]')
        ->assertPresent(waitForModalSelector())
        ->assertSeeIn(modalSelector(), 'Wade Warren gets an email')
        ->assertCount('.im-dialog', 1)
        ->assertPathIs('/confirm');

    clickModalCloseButton($page);

    // A local modal, with the title of the dialog as a string
    waitUntilMissingModal($page)
        ->click("[data-testid='open-notes']")
        ->assertPresent(waitForModalSelector())
        ->assertSeeIn(modalSelector().' .im-modal-title', 'Open the notes?')
        ->click(modalSelector().' .im-alert-dialog-action')
        ->assertNotPresent('[role="alertdialog"]')
        ->assertSeeIn(modalSelector(), 'Wade prefers email over phone calls.')
        ->assertNoJavaScriptErrors();
});
