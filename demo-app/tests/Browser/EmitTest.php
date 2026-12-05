<?php

use App\Models\User;

it('dispatches events both ways between nested modals', function (bool $navigate) {
    visit(withNavigate('/emit', $navigate))
        ->waitForText('Emit')
        ->click('Open Modal')
        ->assertPresent(waitForModalSelector())
        ->click('Add Role')
        ->assertPresent(waitForModalSelector(1))
        ->click('Push message to parent')
        ->assertSeeIn("[data-testid='message']", 'Hello from child')
        ->assertSeeIn("[data-testid='greeting']", 'Thanks from '.User::first()->name)
        ->assertNoJavaScriptErrors();
})->with('navigate');
