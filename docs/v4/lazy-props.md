# Lazy Props

Lazy props delay the evaluation of a prop, so the modal doesn't receive it when it first opens. They work like [Inertia's lazy data evaluation](https://inertiajs.com/docs/v3/data-props/partial-reloads#lazy-data-evaluation), so the data only loads once you ask for it.

To make a prop lazy, use Inertia's `optional` method and pass a callback that returns the data. On Laravel Rust, use the `inertia::optional` function, and on Laravel Go, the `inertia.Optional` function:

::: code-group

```php [Laravel PHP]
use Inertia\Inertia;

// $team is the Team model of the route...

return Inertia::modal('Teams/Show', [
    'team' => $team,
    'members' => Inertia::optional(fn () => $team->members),
]);
```

```rust [Laravel Rust]
use inertiaui_modal::{Modal, modal};
use laravel::inertia::{self, props};

use crate::models::{Member, Team};

pub async fn show(team: Team) -> Modal {
    let team_id = team.id;

    modal("Teams/Show", props! {
        team,
        members => inertia::optional(async move || {
            Member::query()
                .filter(Member::team_id.eq(team_id))
                .get()
                .await
        }),
    })
}
```

```go [Laravel Go]
package teams

import (
	modal "github.com/inertiaui/modal/go"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Show(r *web.Request) *web.Response {
	team, err := model.FromRoute[models.Team](r, "team")
	if err != nil {
		return web.Fail(err)
	}

	members := model.Query[models.Member]().WhereEq("team_id", team.ID)

	return modal.Render("Teams/Show", inertia.Props{
		"team":    team,
		"members": inertia.Optional(members.Get),
	})
}
```

:::

On the frontend, load the lazy prop with the `reload` method:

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
    )
}
```

:::

See [Reload Props](/v4/reload-props) for everything the `reload` method accepts. To load a lazy prop once part of the modal scrolls into view, see [Load When Visible](/v4/load-when-visible).
