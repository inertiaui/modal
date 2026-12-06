# Testing

Inertia Modal adds assertions to Laravel's HTTP tests, so you may check that a route responds with a modal, and that a form closes it. For browser tests, it provides the selectors of its markup. Laravel PHP, Laravel Rust, and Laravel Go run the same assertions, with the names of each backend.

## Asserting Modal Responses

The `assertModal` method asserts that the response is a modal, rendered with `Inertia::modal`. You may pass the component name to check it as well. On Laravel Rust, import the `AssertModal` trait, whose `assert_modal` method takes the component name. On Laravel Go, the `modaltest.AssertModal` function takes the test, the response, and the component name:

::: code-group

```php [Laravel PHP]
use App\Models\User;

test('the edit form opens in a modal', function () {
    $user = User::factory()->create();

    $this->get(route('users.edit', $user))
        ->assertModal('Users/Edit');
});
```

```rust [Laravel Rust]
use inertiaui_modal::testing::AssertModal;
use laravel::testing::prelude::*;

use crate::http::handlers::users;
use crate::models::User;

#[laravel::test]
async fn the_edit_form_opens_in_a_modal(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get(route!(users::edit, &user)?)
        .await
        .assert_modal("Users/Edit");

    Ok(())
}
```

```go [Laravel Go]
package feature_test

import (
	"testing"

	"github.com/inertiaui/modal/go/modaltest"

	"app/database/factories"
	"app/tests"
)

func TestTheEditFormOpensInAModal(t *testing.T) {
	client := tests.New(t)

	user := client.Create(factories.User)

	res := client.Get(client.Route("users.edit", "user", &user))

	modaltest.AssertModal(t, res, "Users/Edit")
}
```

:::

With PHPUnit, the same test is a method of your test case:

```php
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

To check the [base URL](/v4/base-route-url) as well, pass it as the second argument. On Laravel Rust, chain the `assert_modal_base_url` method, and on Laravel Go, call the `modaltest.AssertBaseURL` function. A test request is a direct visit, so the base URL is the one from `baseRoute` or `baseUrl`. For a URL on your app's own origin, the modal holds the path with its query string, so pass the path instead of the full URL, such as `route('users.index', absolute: false)` instead of `route('users.index')` on Laravel PHP, and the path instead of `client.Route(...)` on Laravel Go:

::: code-group

```php [Laravel PHP]
// $user is a User the test created...

$this->get(route('users.edit', $user))
    ->assertModal('Users/Edit', '/users');
```

```rust [Laravel Rust]
# use inertiaui_modal::testing::AssertModal;
# use laravel::testing::prelude::*;
# use crate::http::handlers::users;
# let user = crate::models::User::factory().create().await?;
// user is a User the test created...

app.get(route!(users::edit, &user)?)
    .await
    .assert_modal("Users/Edit")
    .assert_modal_base_url("/users");
```

```go [Laravel Go]
# package feature_test
#
# import (
# 	"testing"
#
# 	"github.com/inertiaui/modal/go/modaltest"
# 	"go.laravel.com/laraveltest"
#
# 	"app/models"
# )
#
# func _(t *testing.T, client *laraveltest.Client, user models.User) {
// user is a User the test created...

res := client.Get(client.Route("users.edit", "user", &user))

modaltest.AssertModal(t, res, "Users/Edit")
modaltest.AssertBaseURL(t, res, "/users")
# }
```

:::

To assert that the modal has no base URL, pass `null`. On Laravel Rust, pass `None`, and on Laravel Go, an empty string:

::: code-group

```php [Laravel PHP]
$this->get(route('roles.create'))
    ->assertModal('Roles/Create', null);
```

```rust [Laravel Rust]
# use inertiaui_modal::testing::AssertModal;
# use laravel::testing::prelude::*;
# use crate::http::handlers::roles;
app.get(route!(roles::create)?)
    .await
    .assert_modal("Roles/Create")
    .assert_modal_base_url(None);
```

```go [Laravel Go]
# package feature_test
#
# import (
# 	"testing"
#
# 	"github.com/inertiaui/modal/go/modaltest"
# 	"go.laravel.com/laraveltest"
# )
#
# func _(t *testing.T, client *laraveltest.Client) {
res := client.Get(client.Route("roles.create"))

modaltest.AssertModal(t, res, "Roles/Create")
modaltest.AssertBaseURL(t, res, "")
# }
```

:::

The `assertModal` method returns the response, so you may chain Inertia's `assertInertia` method to check the modal's props. On Laravel Rust, the `assert_inertia` method returns the page to assert on. On Laravel Go, the `modaltest.AssertModal` function returns the response, so you may chain its `AssertProp` and `AssertInertiaMatches` methods:

::: code-group

```php [Laravel PHP]
use Inertia\Testing\AssertableInertia as Assert;

// $user is a User the test created...

$this->get(route('users.edit', $user))
    ->assertModal('Users/Edit', '/users')
    ->assertInertia(fn (Assert $page) => $page
        ->where('user.id', $user->id)
        ->has('roles')
    );
```

```rust [Laravel Rust]
use inertiaui_modal::testing::AssertModal;
# use laravel::testing::prelude::*;
# use crate::http::handlers::users;
# let user = crate::models::User::factory().create().await?;

// user is a User the test created...

app.get(route!(users::edit, &user)?)
    .await
    .assert_modal("Users/Edit")
    .assert_modal_base_url("/users")
    .assert_inertia()
    .equals("user.id", user.id)
    .has("roles");
```

```go [Laravel Go]
# package feature_test
#
# import (
# 	"testing"
#
# 	"github.com/inertiaui/modal/go/modaltest"
# 	"go.laravel.com/laraveltest"
# 	"go.laravel.com/webtest"
#
# 	"app/models"
# )
#
# func _(t *testing.T, client *laraveltest.Client, user models.User) {
// user is a User the test created...

res := client.Get(client.Route("users.edit", "user", &user))

modaltest.AssertBaseURL(t, res, "/users")
modaltest.AssertModal(t, res, "Users/Edit").
	AssertProp("user.id", user.ID).
	AssertInertiaMatches(func(props *webtest.JSON) {
		props.Has("roles")
	})
# }
```

:::

## Asserting Closed Modals

The [`closeModal`](/v4/close-modal#closing-from-the-server) method sends its instruction to the browser as Inertia flash data. To assert that a response closes the modal, you may use Inertia's `assertInertiaFlash` method with the `ModalServiceProvider::FLASH_CLOSE` key. Its value is `top` for the top modal and `all` for every modal. On Laravel Rust, follow the redirect and check the page's flash data with the `flash` assertion. On Laravel Go, the test client follows the redirect, so you may check the page's flash data with the `AssertFlash` method and the `modal.FlashClose` key:

::: code-group

```php [Laravel PHP]
use InertiaUI\Modal\ModalServiceProvider;

$this->post(route('roles.store'), ['name' => 'Editor'])
    ->assertRedirect()
    ->assertInertiaFlash(ModalServiceProvider::FLASH_CLOSE, 'top');
```

```rust [Laravel Rust]
use inertiaui_modal::ModalServiceProvider;
# use laravel::testing::prelude::*;

app.post("/roles")
    .from("/roles")
    .form([("name", "Editor")])
    .follow_redirects()
    .await
    .assert_inertia()
    .flash(ModalServiceProvider::FLASH_CLOSE, "top");
```

```go [Laravel Go]
# package feature_test
#
# import (
# 	"net/url"
#
# 	modal "github.com/inertiaui/modal/go"
# 	"go.laravel.com/laraveltest"
# )
#
# func _(client *laraveltest.Client) {
client.From("/roles").
	Post(client.Route("roles.store"), url.Values{"name": {"Editor"}}).
	AssertRedirect("/roles").
	AssertFlash(modal.FlashClose, "top")
# }
```

:::

To close more than one [level](/v4/close-modal#closing-from-the-server), or with a [`result`](/v4/close-modal#returning-a-result), the value is an array instead. It holds the number of `levels` to close, or `'all' => true` for every modal, and the `result` when there is one. To assert a single part of the instruction, such as the result, you may use dot notation. The `flash` assertion of Laravel Rust and the `AssertFlash` method of Laravel Go read the same paths:

::: code-group

```php [Laravel PHP]
use App\Models\Role;
use InertiaUI\Modal\ModalServiceProvider;

$this->post(route('roles.store'), ['name' => 'Editor'])
    ->assertInertiaFlash(ModalServiceProvider::FLASH_CLOSE.'.levels', 1)
    ->assertInertiaFlash(ModalServiceProvider::FLASH_CLOSE.'.result.id', Role::firstWhere('name', 'Editor')->id);
```

```rust [Laravel Rust]
use inertiaui_modal::ModalServiceProvider;
# use laravel::testing::prelude::*;

use crate::models::Role;

let response = app.post("/roles")
    .from("/roles")
    .form([("name", "Editor")])
    .follow_redirects()
    .await;
let role = Role::query()
    .filter(Role::name.eq("Editor"))
    .first()
    .await?
    .expect("the form created the role");

response
    .assert_inertia()
    .flash(&format!("{}.levels", ModalServiceProvider::FLASH_CLOSE), 1)
    .flash(&format!("{}.result.id", ModalServiceProvider::FLASH_CLOSE), role.id);
```

```go [Laravel Go]
# package feature_test
#
# import (
# 	"net/url"
# 	"testing"
#
# 	modal "github.com/inertiaui/modal/go"
# 	"go.laravel.com/laraveltest"
# 	"go.laravel.com/model"
#
# 	"app/models"
# )
#
# func _(t *testing.T, client *laraveltest.Client) {
res := client.From("/roles").
	Post(client.Route("roles.store"), url.Values{"name": {"Editor"}})

role, err := model.Query[models.Role]().WhereEq("name", "Editor").First(client.Context())
if err != nil {
	t.Fatal(err)
}

res.AssertFlash(modal.FlashClose+".levels", 1).
	AssertFlash(modal.FlashClose+".result.id", role.ID)
# }
```

:::

## Testing Requests From a Modal

While modals are open, the browser sends the path of the page beneath them in the `X-InertiaUI-Modal-Base-Url` header, so [redirects back](/v4/base-route-url#redirecting-back) return to that page instead of to the modal URL in the address bar. To test a form in a modal the same way, send the header with the `Modal::HEADER_BASE_URL` constant, or `modal.HeaderBaseURL` on Laravel Go. Pass a path, as the browser does: a full URL on another origin than the test request is ignored:

::: code-group

```php [Laravel PHP]
use InertiaUI\Modal\Modal;

$this->withHeader(Modal::HEADER_BASE_URL, '/roles')
    ->from('/roles/create')
    ->post(route('roles.store'), ['name' => ''])
    ->assertRedirect('/roles');
```

```rust [Laravel Rust]
use inertiaui_modal::Modal;
# use laravel::testing::prelude::*;

app.post("/roles")
    .header(Modal::HEADER_BASE_URL, "/roles")
    .from("/roles/create")
    .form([("name", "")])
    .await
    .assert_redirect_to("/roles");
```

```go [Laravel Go]
# package feature_test
#
# import (
# 	"net/url"
#
# 	modal "github.com/inertiaui/modal/go"
# 	"go.laravel.com/laraveltest"
# )
#
# func _(client *laraveltest.Client) {
client.WithHeader(modal.HeaderBaseURL, "/roles").
	From("/roles/create").
	Post(client.Route("roles.store"), url.Values{"name": {""}}).
	AssertRedirect("/roles")
# }
```

:::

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

The `PestModalHelpers` class belongs to Laravel PHP. The selectors themselves are plain CSS, so you may use them with any browser testing tool, such as Playwright on Laravel Rust and Laravel Go. For the modal at position `0`, they are:

| Method | Selector |
| --- | --- |
| `waitForModalSelector` | `.im-dialog[data-inertiaui-modal-index="0"] div[data-inertiaui-modal-entered="true"]` |
| `modalSelector` | `.im-dialog[data-inertiaui-modal-index="0"]` |
| `closeButtonSelector` | `.im-dialog[data-inertiaui-modal-index="0"] .im-close-button` |
| `modalContentSelector` | `.im-dialog[data-inertiaui-modal-index="0"] .im-modal-content` |
| `slideoverContentSelector` | `.im-dialog[data-inertiaui-modal-index="0"] .im-slideover-content` |
