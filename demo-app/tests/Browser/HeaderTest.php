<?php

it('can open a modal with a custom header', function (bool $navigate) {
    visit(withNavigate('/header', $navigate))
        ->waitForText('Header')
        ->click('Open Modal')
        ->assertPresent(waitForModalSelector())
        ->assertSeeIn("[data-testid='headerValue']", 'Test Header Value')
        ->assertNoJavaScriptErrors();
})->with('navigate');
