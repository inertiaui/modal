# Lazy Props

Lazy props delay the evaluation of a prop, so the modal doesn't receive it when it first opens. This follows the same concept as [Inertia's lazy data evaluation](https://inertiajs.com/docs/v3/data-props/partial-reloads#lazy-data-evaluation): the data only loads once you ask for it.

To make a prop lazy, use Inertia's `optional` method and pass a callback that returns the data:

```php
use Inertia\Inertia;

// $team is the Team model of the route...

return Inertia::modal('Teams/Show', [
    'team' => $team,
    'members' => Inertia::optional(fn () => $team->members),
]);
```

On the frontend, load the lazy prop with the `reload` method. See [Reload Props](/v4/reload-props) for everything `reload` accepts:

::: code-group

```vue [Vue]
<script setup>
defineProps(['team', 'members'])
</script>

<template>
    <Modal #default="{ reload }">
        <button @click="reload({ only: ['members'] })">
            Show members
        </button>

        <div v-if="members?.length">
            <!-- Display members here -->
        </div>
    </Modal>
</template>
```

```jsx [React]
export default function Show({ team, members }) {
    return (
        <Modal>
            {({ reload }) => (
                <>
                    <button onClick={() => reload({ only: ['members'] })}>
                        Show members
                    </button>

                    {members?.length > 0 && (
                        <div>
                            {/* Display members here */}
                        </div>
                    )}
                </>
            )}
        </Modal>
    );
}
```

:::

To load a lazy prop once part of the modal scrolls into view, see [Load When Visible](/v4/load-when-visible).
