<?php

it('can have a backend prop called name', function (bool $navigate) {
    visit(withNavigate('/header', $navigate))
        ->waitForText('Header')
        ->click('Open Modal')
        ->assertPresent(waitForModalSelector())
        ->assertSeeIn("[data-testid='name']", 'Test Name')
        ->assertNoJavaScriptErrors();
})->with('navigate');
