<?php

it('opens a modal with a custom method that sends data', function (bool $navigate) {
    visit(withNavigate('/post-visit', $navigate))
        ->waitForText('POST Visit')
        ->click('Open POST Modal')
        ->assertPresent(waitForModalSelector())
        ->assertSeeIn("[data-testid='message']", 'Hey there!')
        ->assertNoJavaScriptErrors();
})->with('navigate');
