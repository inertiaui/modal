# Testing

Inertia Modal adds assertions to Laravel's HTTP tests, so you may check that a route responds with a modal, and that a form closes it. For browser tests, it provides the selectors of its markup.

## Asserting Modal Responses

The `assertModal` method asserts that the response is a modal, rendered with `Inertia::modal`. You may pass the component name to check it as well:

::: code-group

```php [Pest]
use App\Models\User;

test('the edit form opens in a modal', function () {
    $user = User::factory()->create();

    $this->get(route('users.edit', $user))
        ->assertModal('Users/Edit');
});
```

```php [PHPUnit]
use App\Models\User;
use Tests\TestCase;

class EditUserTest extends TestCase
{
    public function test_the_edit_form_opens_in_a_modal(): void
    {
        $user = User::factory()->create();

        $this->get(route('users.edit', $user))
            ->assertModal('Users/Edit');
    }
}
```

:::

To check the [base URL](/v4/base-route-url) as well, pass it as the second argument. A test request is a direct visit, so the base URL is the one from `baseRoute` or `baseUrl`. For a URL on your app's own origin, the modal holds the path with its query string:

```php
// $user is a User the test created...

$this->get(route('users.edit', $user))
    ->assertModal('Users/Edit', '/users');
```

To assert that the modal has no base URL, pass `null`:

```php
$this->get(route('roles.create'))
    ->assertModal('Roles/Create', null);
```

The `assertModal` method returns the response, so you may chain Inertia's `assertInertia` method to check the modal's props:

```php
use Inertia\Testing\AssertableInertia as Assert;

// $user is a User the test created...

$this->get(route('users.edit', $user))
    ->assertModal('Users/Edit', '/users')
    ->assertInertia(fn (Assert $page) => $page
        ->where('user.id', $user->id)
        ->has('roles')
    );
```

## Asserting Closed Modals

The [`closeModal`](/v4/close-modal#closing-from-the-server) method sends its instruction to the browser as Inertia flash data. To assert that a response closes the modal, you may use Inertia's `assertInertiaFlash` method with the `ModalServiceProvider::FLASH_CLOSE` key. Its value is `top` for the top modal and `all` for every modal:

```php
use InertiaUI\Modal\ModalServiceProvider;

$this->post(route('roles.store'), ['name' => 'Editor'])
    ->assertRedirect()
    ->assertInertiaFlash(ModalServiceProvider::FLASH_CLOSE, 'top');
```

## Browser Testing

Browser tests written with [Pest's browser testing](https://pestphp.com/docs/browser-testing) need to wait until a modal has opened before they interact with it. The `PestModalHelpers` class returns CSS selectors for this. Each method takes the modal's position in the stack, starting at `0` for the bottom modal:

| Method | Selects |
| --- | --- |
| `waitForModalSelector` | The panel, once its enter animation has finished |
| `modalSelector` | The dialog element |
| `closeButtonSelector` | The close button |
| `modalContentSelector` | The panel of a modal |
| `slideoverContentSelector` | The panel of a slideover |

```php
use InertiaUI\Modal\Testing\PestModalHelpers;

it('edits a user in a modal', function () {
    visit('/users')
        ->click('Edit')
        ->assertPresent(PestModalHelpers::waitForModalSelector())
        ->assertSeeIn(PestModalHelpers::modalContentSelector(), 'Edit User')
        ->click(PestModalHelpers::closeButtonSelector())
        ->assertNotPresent(PestModalHelpers::modalSelector());
});
```

A modal stacked on top of it has position `1`, so `PestModalHelpers::waitForModalSelector(1)` waits for the second modal.

<!-- TODO(adapter): confirm that the Vue markup keeps the selectors of PestModalHelpers: .im-dialog with data-inertiaui-modal-index, a div panel with data-inertiaui-modal-entered, .im-close-button, .im-modal-content, and .im-slideover-content. -->
