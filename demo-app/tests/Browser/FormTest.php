<?php

use Illuminate\Support\Str;

it('shows the validation error of a form in the modal', function (bool $navigate) {
    $user = nthUser(2);  // Use unique user to avoid parallel test conflicts

    $page = visit(withNavigate('/users', $navigate))
        ->waitForText($user->name)
        ->click("[data-testid='edit-user-{$user->id}']")
        ->assertSeeIn('.im-modal-content', 'Edit User')
        ->type('name', 'a')
        ->press('Save')
        ->assertSeeIn('.im-modal-content', 'The name field must be at least 3 characters.')
        ->assertSeeIn(modalSelector(), 'The name field must be at least 3 characters.')
        ->assertNotPresent('.im-dialog[data-inertiaui-modal-index="1"]')
        ->assertNoJavaScriptErrors();
})->with('navigate');

it('closes the modal once its form redirects to the base page', function (bool $navigate) {
    $user = nthUser(3);  // Use unique user to avoid parallel test conflicts

    $page = visit(withNavigate('/users', $navigate))
        ->waitForText($user->name)
        ->click("[data-testid='edit-user-{$user->id}']")
        ->assertSeeIn('.im-modal-content', 'Edit User')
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
})->with('navigate');
