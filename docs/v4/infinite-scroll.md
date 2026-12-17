# Infinite Scroll

Like regular Inertia pages, a modal may load a paginated list page by page as the user scrolls, with Inertia's [infinite scroll](https://inertiajs.com/docs/v3/data-props/infinite-scroll). Each page loads from the modal's URL and merges into the modal's props, while the page beneath the modals stays as it is.

Open the activity log in the example below and scroll it. It loads 15 events at a time:

<LiveExample path="/activity" :height="480" />

## Make a Prop Scrollable

On the server, wrap the paginated data in Inertia's `scroll` method. On Laravel Rust, use the `scroll_with` function, which takes a callback that fetches the page. On Laravel Go, pass the `inertia.Scroll` function a function that fetches the page:

::: code-group

```php [Laravel PHP]
use Inertia\Inertia;

// $team is the Team model of the route...

return Inertia::modal('Teams/Members', [
    'team' => $team,
    'members' => Inertia::scroll(fn () => $team->members()->paginate(20)),
]);
```

```rust [Laravel Rust]
use inertiaui_modal::{Modal, modal};
use laravel::inertia::{self, props};

use crate::models::{Member, Team};

pub async fn members(team: Team) -> Modal {
    let team_id = team.id;

    modal("Teams/Members", props! {
        team,
        members => inertia::scroll_with(async move || {
            Member::query()
                .filter(Member::team_id.eq(team_id))
                .order_by(Member::id)
                .paginate(20)
                .await
        }),
    })
}
```

```go [Laravel Go]
package teams

import (
	"context"

	modal "github.com/inertiaui/modal/go"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Members(r *web.Request) *web.Response {
	team, err := model.FromRoute[models.Team](r, "team")
	if err != nil {
		return web.Fail(err)
	}

	return modal.Render("Teams/Members", inertia.Props{
		"team": team,
		"members": inertia.Scroll(func(ctx context.Context) (any, error) {
			return model.Query[models.Member]().
				WhereEq("team_id", team.ID).
				OrderBy("id").
				Paginate(ctx, r.Page(20))
		}),
	})
}
```

:::

## `InfiniteScroll` Component

In your modal, use the `InfiniteScroll` component from the Modal package instead of the one from Inertia. It accepts the same props and slots as Inertia's component, and exposes the same methods, such as `fetchNext`. Outside a modal, the package's `InfiniteScroll` is Inertia's own:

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

The slots expose `failed`, `failedPrevious`, and `failedNext` for requests that fail. Automatic loading pauses in the failed direction until you retry it with the slot's `fetch` function or the component's `fetchNext` or `fetchPrevious` method.

See Inertia's [Infinite Scroll](https://inertiajs.com/docs/v3/data-props/infinite-scroll) documentation for the other props and slots, such as `manual`, `reverse`, and the `next` and `previous` slots.
