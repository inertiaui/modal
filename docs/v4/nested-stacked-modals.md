# Nested / Stacked Modals

A modal may open other modals. Place a `ModalLink` component inside the `Modal` component, and the new modal opens on top of the current one:

::: code-group

```vue [Vue]
<template>
    <Modal>
        <ModalLink href="/roles/create">
            Add Role
        </ModalLink>
    </Modal>
</template>
```

```jsx [React]
export default function EditUser() {
    return (
        <Modal>
            <ModalLink href="/roles/create">
                Add Role
            </ModalLink>
        </Modal>
    )
}
```

:::

Only the top modal handles the `Esc` key, outside clicks, and focus. Closing a modal also closes the modals stacked on top of it, starting with the top one. A modal closed by an opted-in [reload error](/reload-props#closing-unavailable-modals) closes on its own and leaves its children open.

The modals beneath the top one cascade: they shrink and move up, so their top edge shows above the modal in front, even when that modal is as large as they are. To dim, hide, or blur them instead, see the [`stack`](/configuration#stack) option.

In the example below, edit a member and click **New Role**. Saving the role closes only the role modal, and the member's modal selects the new role:

<LiveExample path="/team" />

## Replacing a Modal

To swap the top modal for a new one instead of stacking on it, such as for the steps of a wizard, you may add the `replace` prop to the `ModalLink` component. The top modal closes with the `replace` [close reason](/close-modal#close-reasons), and the new modal opens in its place:

::: code-group

```vue [Vue]
<template>
    <Modal>
        <h1>Step 1</h1>

        <ModalLink href="/onboarding/step-2" replace>
            Next Step
        </ModalLink>
    </Modal>
</template>
```

```jsx [React]
export default function StepOne() {
    return (
        <Modal>
            <h1>Step 1</h1>

            <ModalLink href="/onboarding/step-2" replace>
                Next Step
            </ModalLink>
        </Modal>
    )
}
```

:::

The `visitModal` function accepts the same `replace` option:

```js
visitModal('/onboarding/step-2', { replace: true })
```

A `navigate` modal that replaces another `navigate` modal takes over its history entry, so the Back button skips the replaced modal.

The `close` event of the `ModalLink` that opened the first step fires with the `replace` reason once the next step opens, and the later steps don't report to that link. To act once the last step closes, such as to reload the modal that opened the wizard, listen to the `focus` event of that modal, which fires once no other modal is stacked on it.

### Replacing From the Server

The server may also decide that a modal replaces the one it's opened from, with the `replace` method. On Laravel Go, pass the `modal.Replace` option:

::: code-group

```php [Laravel PHP]
return Inertia::modal('Onboarding/StepTwo')
    ->baseRoute('dashboard')
    ->replace();
```

```rust [Laravel Rust]
use inertiaui_modal::{Modal, modal};

use crate::http::handlers::dashboard;

pub async fn step_two() -> Modal {
    modal("Onboarding/StepTwo", ())
        .base_route(dashboard::index, ())
        .replace(true)
}
```

```go [Laravel Go]
package onboarding

import (
	modal "github.com/inertiaui/modal/go"
	"go.laravel.com/web"
)

func StepTwo(r *web.Request) *web.Response {
	return modal.Render("Onboarding/StepTwo", nil,
		modal.BaseRoute("dashboard"),
		modal.Replace(),
	)
}
```

:::

This also applies when a form in a modal redirects to a modal route. The modal the redirect lands on replaces the top modal instead of stacking on it. A `replace` option on the `ModalLink` or the `visitModal` call takes precedence over the server.

## Communicating Between Modals

The `Modal` slot props contain the `getParentModal` and `getChildModal` functions, which return the modal beneath and the modal on top of the current one. Both return `null` when there's no such modal. For example, a child modal may emit an event to its parent modal:

::: code-group

```vue [Vue]
<template>
    <Modal #default="{ getParentModal }">
        <button type="button" @click="getParentModal().emit('message', 'Hello from child')">
            Push message to parent
        </button>
    </Modal>
</template>
```

```jsx [React]
export default function CreateRole() {
    return (
        <Modal>
            {({ getParentModal }) => (
                <button type="button" onClick={() => getParentModal().emit('message', 'Hello from child')}>
                    Push message to parent
                </button>
            )}
        </Modal>
    )
}
```

:::

Alternatively, you may use the `ref` attribute to get a reference to the modal component and call the method on it:

::: code-group

```vue [Vue]
<script setup>
import { ref } from 'vue'

const modalRef = ref(null)

function sendMessageToParent() {
    modalRef.value.getParentModal().emit('message', 'Hello from child')
}
</script>

<template>
    <Modal ref="modalRef">
        <!-- ... -->
    </Modal>
</template>
```

```jsx [React]
import { useRef } from 'react'

export default function CreateRole() {
    const modalRef = useRef(null)

    function sendMessageToParent() {
        modalRef.current.getParentModal().emit('message', 'Hello from child')
    }

    return (
        <Modal ref={modalRef}>
            {/* ... */}
        </Modal>
    )
}
```

:::

The parent modal listens to the event like any other event:

::: code-group

```vue [Vue]
<template>
    <Modal @message="handleMessage">
        <!-- ... -->
    </Modal>
</template>
```

```jsx [React]
export default function EditUser() {
    function handleMessage(message) {
        console.log(message)
    }

    return (
        <Modal onMessage={handleMessage}>
            {/* ... */}
        </Modal>
    )
}
```

:::

## Listen for Changes

Instead of emitting your own events, you may listen to these built-in events on the `ModalLink` component:

- `after-enter`: Triggered once the modal has finished its enter transition.
- `close`: Triggered when the modal closes.
- `after-leave`: Triggered after the modal has closed, its transition has ended, and it has been removed from the DOM.
- `blur`: Triggered when another modal opens on top of the modal, so it's no longer the top modal.
- `focus`: Triggered when the child modal closes and the modal is the top modal again.

For example, the parent modal may react once the child modal closes:

::: code-group

```vue [Vue]
<script setup>
function handleClosedChildModal() {
    console.log('Child modal closed')
}
</script>

<template>
    <Modal>
        <ModalLink href="/roles/create" @close="handleClosedChildModal">
            Add Role
        </ModalLink>
    </Modal>
</template>
```

```jsx [React]
export default function EditUser() {
    function handleClosedChildModal() {
        console.log('Child modal closed')
    }

    return (
        <Modal>
            <ModalLink href="/roles/create" onClose={handleClosedChildModal}>
                Add Role
            </ModalLink>
        </Modal>
    )
}
```

:::

Another example is reloading the parent modal's props once the child modal closes, as described in [Reload Props](/reload-props#example-with-nested-stacked-modal).

## Returning a Result to the Parent

The `close` event receives the `reason` and the `result` the child modal closed with. A child modal may close with a result, such as the role it created, so the parent modal may select it without a reload:

::: code-group

```vue [Vue]
<script setup>
import { useForm } from '@inertiajs/vue3'

const form = useForm({ name: '', role_id: null })
</script>

<template>
    <Modal>
        <ModalLink href="/roles/create" @close="({ result }) => result && (form.role_id = result.id)">
            Add Role
        </ModalLink>
    </Modal>
</template>
```

```jsx [React]
import { useForm } from '@inertiajs/react'

export default function EditUser() {
    const form = useForm({ name: '', role_id: null })

    return (
        <Modal>
            <ModalLink href="/roles/create" onClose={({ result }) => result && form.setData('role_id', result.id)}>
                Add Role
            </ModalLink>
        </Modal>
    )
}
```

:::

The child modal closes with a result through its `resolve` method, or from the server with the `result` argument of `closeModal`, as the next section shows. The result goes to the `ModalLink` that opened the child modal, so each level only hears from the modal right above it. See [Closing With a Result](/close-modal#closing-with-a-result) for the other ways to receive it.

## Form Submissions in Nested Modals

A form in a nested modal submits like any other Inertia form. Once the controller redirects back with `closeModal`, only the top modal closes, and the parent modal stays open:

::: code-group

```php [Laravel PHP]
use App\Http\Requests\StoreRoleRequest;
use App\Models\Role;

class RoleController
{
    public function store(StoreRoleRequest $request)
    {
        Role::create($request->validated());

        return back()->closeModal();
    }
}
```

```rust [Laravel Rust]
use inertiaui_modal::CloseModal;
use laravel::model::create;
use laravel::prelude::*;

use crate::models::Role;

#[laravel::input(fills = Role)]
#[validate(authenticated)]
pub struct NewRole {
    #[validate(required)]
    pub name: String,
}

pub async fn store(Valid(input): Valid<NewRole>) -> laravel::Result<Redirect> {
    create!(Role { ..input }).await?;

    Ok(Redirect::back().close_modal())
}
```

```go [Laravel Go]
package roles

import (
	modal "github.com/inertiaui/modal/go"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type StoreRole struct {
	Name string `json:"name"`
}

func (f *StoreRole) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Name, rule.Required))
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[StoreRole]()
	if err != nil {
		return web.Fail(err)
	}

	if err := model.Create(r, &models.Role{Name: form.Name}); err != nil {
		return web.Fail(err)
	}

	modal.Close(r)

	return web.Back()
}
```

:::

The form in the child modal uses Inertia's form helper:

::: code-group

```vue [Vue]
<script setup>
import { useForm } from '@inertiajs/vue3'

const form = useForm({ name: '' })
</script>

<template>
    <Modal>
        <form @submit.prevent="form.post('/roles')">
            <input v-model="form.name" type="text" />
            <p v-if="form.errors.name">{{ form.errors.name }}</p>

            <button type="submit" :disabled="form.processing">Save</button>
        </form>
    </Modal>
</template>
```

```jsx [React]
import { useForm } from '@inertiajs/react'

export default function CreateRole() {
    const form = useForm({ name: '' })

    function submit(event) {
        event.preventDefault()
        form.post('/roles')
    }

    return (
        <Modal>
            <form onSubmit={submit}>
                <input type="text" value={form.data.name} onChange={(event) => form.setData('name', event.target.value)} />
                {form.errors.name && <p>{form.errors.name}</p>}

                <button type="submit" disabled={form.processing}>Save</button>
            </form>
        </Modal>
    )
}
```

:::

A validation error redirects back to the page beneath the modals as well, which keeps every modal open and shows the error in the form. See [Closing From the Server](/close-modal#closing-from-the-server) for more.

To hand the created role back to the parent modal, pass it as the `result`. On Laravel Rust, chain the `close_modal_with` method instead, and on Laravel Go, call `modal.CloseWith`:

::: code-group

```php [Laravel PHP]
$role = Role::create($request->validated());

return back()->closeModal(result: ['id' => $role->id, 'name' => $role->name]);
```

```rust [Laravel Rust]
# use inertiaui_modal::CloseModal;
# use laravel::model::create;
# use laravel::prelude::*;
# use serde_json::json;
# use crate::models::Role;
# #[laravel::input(fills = Role)]
# #[validate(authenticated)]
# pub struct NewRole {
#     #[validate(required)]
#     pub name: String,
# }
# pub async fn store(Valid(input): Valid<NewRole>) -> laravel::Result<Redirect> {
let role = create!(Role { ..input }).await?;

Ok(Redirect::back().close_modal_with(json!({ "id": role.id, "name": role.name })))
# }
```

```go [Laravel Go]
# import (
# 	modal "github.com/inertiaui/modal/go"
# 	"go.laravel.com/model"
# 	"go.laravel.com/web"
#
# 	"app/models"
# )
#
# type StoreRole struct {
# 	Name string `json:"name"`
# }
#
# func _(r *web.Request, form StoreRole) *web.Response {
role := models.Role{Name: form.Name}
if err := model.Create(r, &role); err != nil {
	return web.Fail(err)
}

modal.CloseWith(r, map[string]any{"id": role.ID, "name": role.Name})

return web.Back()
# }
```

:::

### Closing Several Levels

A form in the third modal of a stack may finish the work of the second one as well, such as a role picker inside an invite modal. To close both, pass the number of modals to close as `levels`. On Laravel Rust, chain the `close_modals_with` method with the number and the result. On Laravel Go, call `modal.CloseLevelsWith` with the number and the result. The modals beneath them stay open, and the result goes to the lowest modal that closes, so the modal that opened it receives the result:

::: code-group

```php [Laravel PHP]
// $role is the Role the form created...

return back()->closeModal(levels: 2, result: ['id' => $role->id]);
```

```rust [Laravel Rust]
# use inertiaui_modal::CloseModal;
# use laravel::http::Redirect;
# use laravel::model::create;
# use serde_json::json;
# let role = create!(crate::models::Role { name: "Editor" }).await?;
// role is the Role the form created...

# let _: Redirect =
Redirect::back().close_modals_with(2, json!({ "id": role.id }))
# ;
```

```go [Laravel Go]
# import (
# 	modal "github.com/inertiaui/modal/go"
# 	"go.laravel.com/web"
#
# 	"app/models"
# )
#
# func _(r *web.Request, role models.Role) *web.Response {
// role is the Role the form created...

modal.CloseLevelsWith(r, 2, map[string]any{"id": role.ID})

return web.Back()
# }
```

:::
