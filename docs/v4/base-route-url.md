# Base Route / URL

By default, opening a modal doesn't change the URL. The page stays where it is, and the modal opens on top of it. You may also show the modal's own URL in the address bar while it's open, which has a few benefits:

- Users may bookmark the modal and share its URL with others.
- The modal becomes part of the browser history, so the Back and Forward buttons close and reopen it.
- Opening the modal URL in a new tab shows the modal over the page it belongs to.

## Define a Base Route

The base route is the page beneath the modal on a direct visit, such as a refresh, a bookmark, or a link from another site. To define it, return `Inertia::modal` from your controller instead of `Inertia::render`. On Laravel Rust, call the `modal` function in your handler instead of `inertia::render`. On Laravel Go, return `modal.Render` from your handler instead of `inertia.Render`. Each accepts the same props as the function it replaces. On Laravel PHP, that includes `Arrayable` props, a `ProvidesInertiaProperties` class, and an enum as the component name. On Laravel Rust, it includes props built with `props!` and any `Serialize` value. On Laravel Go, it takes one `inertia.Props` map, with any value that encodes as JSON:

::: code-group

```php [Laravel PHP]
return Inertia::modal('Users/Edit', [
    'roles' => Role::pluck('name', 'id'),
    'user' => $user,
]);
```

```rust [Laravel Rust]
use inertiaui_modal::{Modal, modal};
use laravel::inertia::props;

use crate::models::{Role, User};

pub async fn edit(user: User) -> laravel::Result<Modal> {
    let roles = Role::all().await?;

    Ok(modal("Users/Edit", props! { roles, user }))
}
```

```go [Laravel Go]
package users

import (
	modal "github.com/inertiaui/modal/go"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Edit(r *web.Request) *web.Response {
	user, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}

	roles, err := model.Query[models.Role]().OrderBy("name").Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return modal.Render("Users/Edit", inertia.Props{
		"roles": roles,
		"user":  user,
	})
}
```

:::

Then chain the `baseRoute` method to set the base route. Like Laravel's `route` helper, it accepts the route parameters as its second argument. On Laravel Rust, the `base_route` method takes the route's handler and its parameters, as the `route!` macro does. On Laravel Go, pass the `modal.BaseRoute` option, which takes the route's name and its parameters, as `urls.Route` does:

::: code-group

```php [Laravel PHP]
return Inertia::modal('Users/Edit', ['user' => $user])
    ->baseRoute('users.index');
```

```rust [Laravel Rust]
use inertiaui_modal::{Modal, modal};
use laravel::inertia::props;

use crate::http::handlers::users;
use crate::models::User;

pub async fn edit(user: User) -> Modal {
    modal("Users/Edit", props! { user })
        .base_route(users::index, ())
}
```

```go [Laravel Go]
# package users
#
# import (
# 	modal "github.com/inertiaui/modal/go"
# 	"go.laravel.com/inertia"
# 	"go.laravel.com/model"
# 	"go.laravel.com/web"
#
# 	"app/models"
# )
#
func Edit(r *web.Request) *web.Response {
	user, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}

	return modal.Render("Users/Edit", inertia.Props{
		"user": user,
	}, modal.BaseRoute("users.index"))
}
```

:::

To use a URL instead of a named route, you may use the `baseUrl` method:

::: code-group

```php [Laravel PHP]
return Inertia::modal('Users/Edit', ['user' => $user])
    ->baseUrl('/users');
```

```rust [Laravel Rust]
# use inertiaui_modal::{Modal, modal};
# use laravel::inertia::props;
# use crate::models::User;
pub async fn edit(user: User) -> Modal {
    modal("Users/Edit", props! { user })
        .base_url("/users")
}
```

```go [Laravel Go]
# package users
#
# import (
# 	modal "github.com/inertiaui/modal/go"
# 	"go.laravel.com/inertia"
# 	"go.laravel.com/model"
# 	"go.laravel.com/web"
#
# 	"app/models"
# )
#
func Edit(r *web.Request) *web.Response {
	user, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}

	return modal.Render("Users/Edit", inertia.Props{
		"user": user,
	}, modal.BaseURL("/users"))
}
```

:::

### How the Base URL Is Chosen

The base route only applies to direct visits. A modal you open from a page stays on top of that page, wherever the base route points. Inertia Modal picks the base URL in this order:

1. The page the modal opens from, or the page beneath the modals that are already open.
2. For a visit made by Inertia's router, such as a redirect to a modal route, the page the visit came from.
3. The URL you passed to `baseRoute` or `baseUrl`, to `base_route` or `base_url` on Laravel Rust, or to `modal.BaseRoute` or `modal.BaseURL` on Laravel Go.

A URL from the browser only counts when it's on your app's own origin. The Referer header of a regular browser request, such as a link from another site, never counts as the base URL. A base URL that points to the modal itself is skipped as well.

Inertia answers a modal request with a full page visit to the modal URL once your assets changed, such as after a deploy. The modal still opens over the page it was opened from, not over the base route. See [Asset Version Changes](/programmatic-usage#asset-version-changes) for more.

A form that redirects to a modal route over its own page, such as a login form that redirects to a two-factor modal, opens the modal over that page instead of over a skeleton. The page stays mounted and keeps its state, as on a form submission that redirects back to it. This applies to submissions that preserve state, which the form helper, the `Form` component, and the router's `post`, `put`, `patch`, and `delete` methods do by default. Until the modal opens, the router renders that page with the modal URL, so the `onSuccess` callback of the submission, and the router's `navigate` and `success` events, receive that page instead of the modal page. A `Link` or another `GET` visit still renders the modal page over a skeleton first, and then the page beneath.

## Open a Modal With Its URL

To show the modal URL in the address bar, add the `navigate` prop to the `ModalLink` component:

::: code-group

```vue [Vue]
<template>
    <ModalLink navigate href="/users/create">
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink navigate href="/users/create">
            Create User
        </ModalLink>
    )
}
```

:::

The `visitModal` function accepts the same `navigate` option:

```js
visitModal('/users/create', { navigate: true })
```

### Configure Globally

Instead of adding the `navigate` prop to each `ModalLink`, you may turn it on for every modal with the `putConfig` function, like the other [configuration options](/configuration#default-configuration):

::: code-group

```js [Vue]
import { putConfig } from '@inertiaui/modal-vue'

putConfig('navigate', true)
```

```js [React]
import { putConfig } from '@inertiaui/modal-react'

putConfig('navigate', true)
```

:::

## Browser History

Each modal you open with `navigate` gets its own history entry, so nested modals get one each. The Back button closes the top modal, and the Forward button opens it again, at any depth of the stack. The page beneath the modals keeps its state and doesn't remount while you move through these entries.

Closing a modal yourself returns to the history entry it was opened from, so Forward reopens it afterwards. A modal opened by a [direct visit](#direct-visits) has no such entry, so closing it replaces the current entry with the base URL instead of leaving your app.

The contacts in the example below open with `navigate`. View a contact, edit it, and use the Back and Forward buttons above the example:

<LiveExample path="/contacts" />

### Visits From a Modal

An Inertia visit while modals are open, such as a form submission from a modal, decides what happens to the modals:

- A visit that lands back on the page beneath the modals keeps them open, such as a redirect back with validation errors.
- A visit to any other page closes every modal.

To close a modal once its form succeeds, redirect back with `closeModal`, as described in [Closing From the Server](/close-modal#closing-from-the-server).

A visit from a `navigate` modal replaces the modal's history entry, so the Back and Forward buttons don't return to a form that was already submitted.

### Reloading the Page Beneath

While a modal URL shows in the address bar, the page beneath it still lives at its own URL. Partial reloads of that page, such as its [deferred props](https://inertiajs.com/docs/v3/data-props/deferred-props) and [polls](https://inertiajs.com/docs/v3/data-props/polling), go to the base URL, and the modal URL stays in the address bar.

## Redirecting Back

Requests made while modals are open carry the URL of the page beneath them. Inertia Modal uses it as the previous URL of the request, so redirects back and validation redirects return to the page beneath the modals instead of to the modal URL in the address bar:

::: code-group

```php [Laravel PHP]
use App\Http\Requests\UpdateUserRequest;
use App\Models\User;

class UserController
{
    public function update(UpdateUserRequest $request, User $user)
    {
        $user->update($request->validated());

        return back();
    }
}
```

```rust [Laravel Rust]
use laravel::model::update;
use laravel::prelude::*;

use crate::models::User;

#[laravel::input(fills = User)]
#[validate(authenticated)]
pub struct UpdateUser {
    #[validate(required)]
    pub name: String,
    #[validate(required, email)]
    pub email: String,
}

pub async fn update(
    mut user: User,
    Valid(input): Valid<UpdateUser>,
) -> laravel::Result<Redirect> {
    update!(user { ..input }).await?;

    Ok(Redirect::back())
}
```

```go [Laravel Go]
package users

import (
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type UpdateUser struct {
	Name  string `json:"name"`
	Email string `json:"email"`
}

func (f *UpdateUser) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required),
		rule.Field(&f.Email, rule.Required, rule.Email),
	)
}

func Update(r *web.Request) *web.Response {
	user, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[UpdateUser]()
	if err != nil {
		return web.Fail(err)
	}

	err = model.Update(r, &user, db.Values{"name": form.Name, "email": form.Email})
	if err != nil {
		return web.Fail(err)
	}

	return web.Back()
}
```

:::

A previous URL on another origin is ignored. Your code reads the previous URL as the request's `Referer` header on every backend.

On Laravel Rust, the `HandleModalRequests` middleware that the `ModalServiceProvider` registers does this work. `Redirect::back()` reads the `Referer` header the request arrived with, so the middleware points redirects to that URL at the page beneath the modals once the response is ready. It keeps the query string and the fragment that `with_query` and `with_fragment` add. A redirect built another way to the same URL changes as well.

On Laravel Go, the `modal.Middleware` that `modal.New` adds to the `web` group does this work. It points the request's `Referer` header at the page beneath the modals before your handler runs, and `web.Back` and validation redirects read it from there.

## Direct Visits

A direct visit to a modal URL, such as a refresh, a bookmark, or a link from another site, renders the modal at once over a skeleton page. Inertia Modal then loads the base URL beneath it with a regular Inertia visit, while the modal URL stays in the address bar. The base route runs in its own request, with all of its middleware.

A base URL may itself be a modal route. That modal then opens beneath the first one, and its own base URL loads next. Inertia Modal follows this chain up to five levels deep, and stops early once it loops back to a URL it already opened.

A modal route without a base URL keeps the skeleton beneath the modal. Closing that modal visits the home page, `/`.

The example below starts with a direct visit to a contact's URL. The modal shows at once, and the slower contacts page loads beneath it. Click the reload button above the example to visit it again:

<LiveExample path="/contacts/1" />

### Skeleton

The skeleton is the page that shows beneath the modal until the base page has loaded. The default skeleton is an empty screen, which the backdrop covers. To make the switch to the base page less visible, you may use a page component with your app's layout and an empty body, so the navigation is already in place. Pass the component to the `skeleton` option, before you call `createInertiaApp`:

::: code-group

```js [Vue]
import { putConfig } from '@inertiaui/modal-vue'
import AppSkeleton from './Layouts/AppSkeleton.vue'

putConfig('skeleton', AppSkeleton)
```

```jsx [React]
import { putConfig } from '@inertiaui/modal-react'
import AppSkeleton from './Layouts/AppSkeleton'

putConfig('skeleton', AppSkeleton)
```

:::

The skeleton renders as the page, so it receives the props of the modal page, including your shared data, and may use a layout like any other page. The `skeleton` prop of the `ModalRoot` component takes precedence over the option, as described in [Custom App Mounting](/custom-app-mounting#skeleton).
