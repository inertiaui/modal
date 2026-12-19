# Reload Props

Like [regular Inertia pages](https://inertiajs.com/docs/v3/data-props/partial-reloads), a modal may reload its props without a full page refresh. The request goes to the modal's own URL, and the page beneath the modals stays as it is. To reload the props, use the `reload` slot prop of the `Modal` component:

::: code-group

```vue [Vue]
<script setup>
defineProps(['permissions', 'roles'])
</script>

<template>
    <Modal #default="{ reload }">
        <button @click="reload()">
            Reload all
        </button>
    </Modal>
</template>
```

```jsx [React]
export default function EditRole({ permissions, roles }) {
    return (
        <Modal>
            {({ reload }) => (
                <button onClick={() => reload()}>
                    Reload all
                </button>
            )}
        </Modal>
    )
}
```

:::

To reload only some props, pass the `only` or `except` option:

```js
reload({ only: ['permissions'] })
reload({ except: ['roles'] })
```

Like regular Inertia requests, a reload may send data and headers, and use another HTTP method:

```js
reload({ data: { email: 'john.doe@example.com' } })
reload({ headers: { 'X-Custom-Header': 'value' } })
reload({ method: 'post' })
```

After a reload, the modal takes the URL of the response, so the data of a `GET` reload stays in the query string of later reloads. To keep the modal's URL as it is, pass the `preserveUrl` option:

```js
reload({ data: { search: 'john' }, preserveUrl: true })
```

Props the server marks with `Inertia::merge` or `Inertia::deepMerge` are merged into the current props instead of replacing them. To replace a merge prop instead, pass its name to the `reset` option:

```js
reload({ reset: ['activities'] })
```

Laravel sends the validation errors with every response, so a partial reload clears the errors the modal received. Deferred props, polls, and the `WhenVisible` and `InfiniteScroll` components keep them, unless the response has new errors. To do the same for a reload, pass the `preserveErrors` option:

```js
reload({ only: ['roles'], preserveErrors: true })
```

## Lifecycle Events

To track the state of a reload, you may pass Inertia-style lifecycle callbacks to the `reload` method:

::: code-group

```vue [Vue]
<script setup>
import { ref } from 'vue'

const loading = ref(false)

function reloadWithEvents(reload) {
    reload({
        only: ['permissions'],
        onStart: () => {
            loading.value = true
        },
        onSuccess: (props) => {
            console.log('Reload successful', props)
        },
        onError: (error) => {
            console.error('Reload failed', error)
        },
        onFinish: () => {
            loading.value = false
        },
    })
}
</script>

<template>
    <Modal #default="{ reload }">
        <button @click="reloadWithEvents(reload)">
            Reload permissions
        </button>
    </Modal>
</template>
```

```jsx [React]
import { useState } from 'react'

export default function EditRole({ permissions }) {
    const [loading, setLoading] = useState(false)

    function reloadWithEvents(reload) {
        reload({
            only: ['permissions'],
            onStart: () => {
                setLoading(true)
            },
            onSuccess: (props) => {
                console.log('Reload successful', props)
            },
            onError: (error) => {
                console.error('Reload failed', error)
            },
            onFinish: () => {
                setLoading(false)
            },
        })
    }

    return (
        <Modal>
            {({ reload }) => (
                <button onClick={() => reloadWithEvents(reload)} disabled={loading}>
                    {loading ? 'Loading...' : 'Reload permissions'}
                </button>
            )}
        </Modal>
    )
}
```

:::

The `reload` method accepts the following lifecycle callbacks:

- `onStart`: Called when the reload request starts.
- `onSuccess`: Called when the reload succeeds. It receives the modal's props after the reload.
- `onError`: Called when the reload fails. It receives the error.
- `onFinish`: Called once the reload completes, after it succeeded or failed.

The `reload` method also returns a promise, which resolves once the reload has finished.

Alternatively, you may use the `ref` attribute to get a reference to the modal component and call its `reload` method:

::: code-group

```vue [Vue]
<script setup>
import { ref } from 'vue'

const modalRef = ref(null)

function reloadPermissions() {
    modalRef.value.reload({ only: ['permissions'] })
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

export default function EditRole({ permissions, roles }) {
    const modalRef = useRef(null)

    function reloadPermissions() {
        modalRef.current.reload({ only: ['permissions'] })
    }

    return (
        <Modal ref={modalRef}>
            {/* ... */}
        </Modal>
    )
}
```

:::

A child component of the modal may call the `reload` method of the [`useModal`](/modal-props#accessing-props-using-usemodal) function as well.

## Reloading the Stack

To refresh the page beneath and every open modal or slideover after a save, you may call `reloadAll` from `useModalStack`:

::: code-group

```js [Vue]
import { useModalStack } from '@inertiaui/modal-vue'

const { reloadAll } = useModalStack()

reloadAll()
```

```jsx [React]
import { useModalStack } from '@inertiaui/modal-react'

export default function EditAppointment() {
    const { reloadAll } = useModalStack()

    return <button onClick={() => reloadAll()}>Refresh appointments</button>
}
```

:::

Each modal reloads its own URL. The base page reloads once after the modal requests finish, provided you haven't left the page. Local and component modals have no URL to reload, so they stay as they are. Like Inertia's `router.reload`, the method returns without waiting for the requests to finish.

The `only` and `except` options apply to each page and modal:

```js
reloadAll({ only: ['appointments'] })
```

### Closing Unavailable Modals

Errors keep their usual Inertia handling by default. To close a modal whose record no longer exists, you may opt in to specific HTTP error statuses:

```js
reloadAll({ closeOnError: [404] })
```

A matching error closes only that modal with the `error` close reason. Its children stay open, and no error dialog or error page appears for that response. The base page keeps its usual error handling. The same `closeOnError` option is available on a modal's `reload` method.

::: warning Unsaved Changes
A matching status forces the modal to close, even with unsaved changes. Before-close callbacks receive a non-cancelable event. Opt in only to statuses that make the modal unusable. A 401 or 403 means authentication or authorization failed, not necessarily that the record was deleted.
:::

To refresh the stack automatically after closing a modal, see [`reload-on-close`](/configuration#reload-on-close).

## Polling

To reload a modal's props on an interval, such as the status of an export, you may use the `poll` method of the `useModal` function. It takes the interval in milliseconds and the same options as `reload`, and returns an object with `start` and `stop` functions:

::: code-group

```vue [Vue]
<script setup>
import { useModal } from '@inertiaui/modal-vue'

defineProps(['export'])

const modal = useModal()

modal.poll(2000, { only: ['export'] })
</script>
```

```jsx [React]
import { useModal } from '@inertiaui/modal-react'
import { useEffect } from 'react'

export default function ExportStatus({ export: exportJob }) {
    const modal = useModal()

    useEffect(() => modal.poll(2000, { only: ['export'] }).stop, [modal.id])

    // ...
}
```

:::

The React effect depends on `modal.id` instead of `modal`, as `useModal` returns a new object after every reload, which would restart the polling. See [Effects in React](/modal-props#effects-in-react) for more.

Polling stops once the modal closes. To start polling later, such as from a button, pass `autoStart: false` as the third argument and call `start` yourself:

```js
const { start, stop } = modal.poll(2000, { only: ['export'] }, { autoStart: false })
```

A poll goes on while the browser tab is in the background. To pause it there, pass `background: 'pause'`:

```js
modal.poll(2000, { only: ['export'] }, { background: 'pause' })
```

A paused poll skips its reloads while the tab is hidden. Once the tab shows again after it skipped a reload, it reloads at once and goes on with its interval from there. The `background` option takes the `continue` and `pause` values of [Inertia's polling](https://inertiajs.com/docs/v3/data-props/polling), but not `throttle`, which is Inertia's default.

## Example With Nested / Stacked Modal

The `reload` function also helps with [nested modals](/nested-stacked-modals). For example, you may reload the parent modal once the child modal closes:

::: code-group

```vue [Vue]
<script setup>
defineProps(['roles'])
</script>

<template>
    <Modal #default="{ reload }">
        <select name="role_id">
            <option v-for="role in roles" :key="role.id" :value="role.id">
                {{ role.name }}
            </option>
        </select>

        <ModalLink href="/roles/create" @close="reload({ only: ['roles'] })">
            Add Role
        </ModalLink>
    </Modal>
</template>
```

```jsx [React]
export default function EditUser({ roles }) {
    return (
        <Modal>
            {({ reload }) => (
                <>
                    <select name="role_id">
                        {roles.map(role => (
                            <option key={role.id} value={role.id}>
                                {role.name}
                            </option>
                        ))}
                    </select>

                    <ModalLink href="/roles/create" onClose={() => reload({ only: ['roles'] })}>
                        Add Role
                    </ModalLink>
                </>
            )}
        </Modal>
    )
}
```

:::

In this example, the child modal creates a new role. Once it closes, the parent modal reloads its `roles` prop, so the new role appears in the select.

The [`reload-on-close`](/configuration#reload-on-close) prop does the same without a `close` handler. It reloads the parent modal only when the user closes the child modal, and not when the server closes it with `closeModal`:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/roles/create" :reload-on-close="{ only: ['roles'] }">
        Add Role
    </ModalLink>
</template>
```

```jsx [React]
export default function EditUser() {
    return (
        <ModalLink href="/roles/create" reloadOnClose={{ only: ['roles'] }}>
            Add Role
        </ModalLink>
    )
}
```

:::
