# Infinite Scroll

Like regular Inertia pages, a modal may load a paginated list page by page as the user scrolls, with Inertia's [infinite scroll](https://inertiajs.com/docs/v3/data-props/infinite-scroll). Each page loads from the modal's URL and merges into the modal's props, while the page beneath the modals stays as it is.

## Make a Prop Scrollable

On the server, wrap the paginated data in Inertia's `scroll` method:

```php
use Inertia\Inertia;

// $team is the Team model of the route...

return Inertia::modal('Teams/Members', [
    'team' => $team,
    'members' => Inertia::scroll(fn () => $team->members()->paginate(20)),
]);
```

## `InfiniteScroll` Component

In your modal, use the `InfiniteScroll` component from the Modal package instead of the one from Inertia. It accepts the same props and slots as Inertia's component. Outside a modal, the package's `InfiniteScroll` is Inertia's own:

<!-- TODO(adapter): confirm the Vue package exports InfiniteScroll with the same behavior. -->

::: code-group

```vue [Vue]
<script setup>
import { InfiniteScroll } from '@inertiajs/vue3' // [!code --]
import { InfiniteScroll, Modal } from '@inertiaui/modal-vue' // [!code ++]

defineProps({
    team: Object,
    members: Object,
})
</script>

<template>
    <Modal>
        <h1>{{ team.name }}</h1>

        <InfiniteScroll data="members">
            <div v-for="member in members.data" :key="member.id">
                {{ member.name }}
            </div>
        </InfiniteScroll>
    </Modal>
</template>
```

```jsx [React]
import { InfiniteScroll } from '@inertiajs/react' // [!code --]
import { InfiniteScroll, Modal } from '@inertiaui/modal-react' // [!code ++]

export default function Members({ team, members }) {
    return (
        <Modal>
            <h1>{team.name}</h1>

            <InfiniteScroll data="members">
                {members.data.map((member) => (
                    <div key={member.id}>{member.name}</div>
                ))}
            </InfiniteScroll>
        </Modal>
    )
}
```

:::

Inside a modal, the list loads its pages as the modal content scrolls. Unlike on a regular page, loading a page never changes the URL, and the loaded pages aren't remembered in the browser history, so the `preserveUrl` prop has no effect there.

See Inertia's [Infinite Scroll](https://inertiajs.com/docs/v3/data-props/infinite-scroll) documentation for the other props and slots, such as `manual`, `reverse`, and the `next` and `previous` slots.
