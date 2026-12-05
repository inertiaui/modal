<?php

it('can programmatically visit a local modal', function (bool $navigate) {
    visit(withNavigate('/visit', $navigate))
        ->waitForText('Visit programmatically')
        ->press('Open Local Modal')
        ->assertPresent(waitForModalSelector())
        ->assertSeeIn('.im-modal-content', 'Hi there!')
        ->assertNoJavaScriptErrors();
})->with('navigate');

it('can programmatically visit a modal', function (bool $navigate) {
    visit(withNavigate('/visit', $navigate))
        ->waitForText('Visit programmatically')
        ->press('Open Route Modal')
        ->assertPresent(waitForModalSelector())
        ->assertSeeIn('.im-modal-content', 'Hi again!')
        ->assertNoJavaScriptErrors();
})->with('navigate');

it('updates the URL for a modal visited from code with navigate', function () {
    $page = visit('/visit')
        ->waitForText('Visit programmatically')
        ->press('Open Route Modal With Navigate')
        ->assertPresent(waitForModalSelector())
        ->assertPathIs('/users/1/edit');

    clickModalCloseButton($page);

    waitUntilMissingModal($page)
        ->assertPathIs('/visit')
        ->assertNoJavaScriptErrors();
});
