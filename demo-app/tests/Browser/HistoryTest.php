<?php

use Illuminate\Support\Str;

it('gives a navigate modal an entry in the browser history', function () {
    $user = firstUser();

    $page = visit('/users?navigate=1')
        ->waitForText($user->name)
        ->click("[data-testid='edit-user-{$user->id}']")
        ->assertPresent(waitForModalSelector())
        ->assertSeeIn('.im-modal-content', 'Edit User')
        ->assertPathIs('/users/'.$user->id.'/edit')
        ->back();

    waitUntilMissingModal($page)
        ->assertPathIs('/users')
        ->assertQueryStringHas('navigate', '1')
        ->forward()
        ->assertPresent(waitForModalSelector())
        ->assertSeeIn('.im-modal-content', 'Edit User')
        ->assertPathIs('/users/'.$user->id.'/edit')
        ->assertNoJavaScriptErrors();
});

it('stays on a page visited before the browser stepped back over a closed modal', function () {
    $user = firstUser();

    $page = visit('/users?navigate=1')
        ->waitForText($user->name)
        ->click("[data-testid='edit-user-{$user->id}']")
        ->assertPresent(waitForModalSelector())
        ->assertPathIs('/users/'.$user->id.'/edit');

    // A busy browser may take the step back only after the next visit pushed its page
    $page->script('(history.go = ((go) => (delta) => setTimeout(() => go(delta), 1000))(history.go.bind(history)), true)');

    clickModalCloseButton($page);

    waitUntilMissingModal($page)
        ->click("[data-testid='nav-visit']")
        ->waitForText('Visit Page')
        ->wait(1.5)
        ->assertPathIs('/visit')
        ->assertSee('Visit Page')
        ->assertNotPresent(modalSelector())
        ->assertNoJavaScriptErrors();
});

it('can redirect back to the same base route', function () {
    $user = nthUser(4);  // Use unique user to avoid parallel test conflicts

    $page = visit('/users?navigate=1')
        ->waitForText($user->name)
        ->click("[data-testid='edit-user-{$user->id}']")
        ->assertSeeIn('.im-modal-content', 'Edit User')
        ->assertPathIs('/users/'.$user->id.'/edit')
        ->type('name', $newName = Str::random(10))
        ->press('Save')
        ->waitForText('User updated successfully!');

    waitUntilMissingModal($page)
        ->assertPathIs('/users');

    test()->assertDatabaseHas('users', [
        'id' => $user->id,
        'name' => $newName,
    ]);

    $page->assertNoJavaScriptErrors();
});

it('does not open a submitted navigate modal again with the Forward button', function (bool $encrypt) {
    config(['inertia.history.encrypt' => $encrypt]);

    $user = nthUser($encrypt ? 18 : 17);  // Use unique user to avoid parallel test conflicts

    $page = visit('/users?navigate=1')
        ->waitForText($user->name)
        ->assertScript("JSON.parse(document.querySelector('script[data-page]').textContent).encryptHistory === true", $encrypt)
        ->click("[data-testid='edit-user-{$user->id}']")
        ->assertSeeIn('.im-modal-content', 'Edit User')
        ->type('name', Str::random(10))
        ->press('Save');

    waitUntilMissingModal($page)
        ->assertPathIs('/users')
        ->forward()
        ->wait(1)
        ->assertPathIs('/users')
        ->assertNotPresent(modalSelector())
        ->assertNoJavaScriptErrors();
})->with(['plain history' => false, 'encrypted history' => true]);

it('can redirect back to a different base route', function () {
    $user = nthUser(5);  // Use unique user to avoid parallel test conflicts

    $page = visit("/users/{$user->id}")
        ->waitForText($user->name)
        ->click("[data-testid='edit-user-{$user->id}']")
        ->assertSeeIn('.im-modal-content', 'Edit User')
        ->assertPathIs('/users/'.$user->id.'/edit')
        ->type('name', $newName = Str::random(10))
        ->press('Save')
        ->waitForText('User updated successfully!');

    waitUntilMissingModal($page)
        ->assertPathIs('/users/'.$user->id);

    test()->assertDatabaseHas('users', [
        'id' => $user->id,
        'name' => $newName,
    ]);

    $page->assertNoJavaScriptErrors();
});
