# Load When Visible

Like regular Inertia pages, a modal may have optional props, which the server only evaluates and sends once the modal asks for them. Combined with the `WhenVisible` component, a prop loads once an element scrolls into view.

## Make a Prop Optional

To make a prop optional, call Inertia's `optional` method and pass a callback that returns the data. On Laravel Rust, use the `inertia::optional` function, and on Laravel Go, the `inertia.Optional` function:

::: code-group

```php [Laravel PHP]
use Inertia\Inertia;

// $invoice is the Invoice model of the route...

return Inertia::modal('Invoices/Show', [
    'invoice' => $invoice,
    'customer' => Inertia::optional(fn () => $invoice->customer),
]);
```

```rust [Laravel Rust]
use inertiaui_modal::{Modal, modal};
use laravel::inertia::{self, props};

use crate::models::{Customer, Invoice};

pub async fn show(invoice: Invoice) -> Modal {
    let customer_id = invoice.customer_id;

    modal("Invoices/Show", props! {
        invoice,
        customer => inertia::optional(async move || {
            Customer::find(customer_id).await
        }),
    })
}
```

```go [Laravel Go]
package invoices

import (
	"context"

	modal "github.com/inertiaui/modal/go"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Show(r *web.Request) *web.Response {
	invoice, err := model.FromRoute[models.Invoice](r, "invoice")
	if err != nil {
		return web.Fail(err)
	}

	return modal.Render("Invoices/Show", inertia.Props{
		"invoice": invoice,
		"customer": inertia.Optional(func(ctx context.Context) (models.Customer, error) {
			return model.Find[models.Customer](ctx, invoice.CustomerID)
		}),
	})
}
```

:::

## `WhenVisible` Component

To load a prop once part of your modal scrolls into view, you may use the `WhenVisible` component. It works the same as Inertia's [built-in component](https://inertiajs.com/docs/v3/data-props/load-when-visible), but reloads the modal's props from the modal's URL, so import it from the Modal package instead of Inertia. Outside a modal, the package's `WhenVisible` is Inertia's own:

::: code-group

```vue [Vue]
<script setup>
import { WhenVisible } from '@inertiajs/vue3' // [!code --]
import { Modal, WhenVisible } from '@inertiaui/modal-vue' // [!code ++]
import { ref } from 'vue'

defineProps({
    invoice: Object,
    customer: Object,
})

const activeTab = ref('invoice')
</script>

<template>
    <Modal>
        <h1>Invoice {{ invoice.id }}</h1>

        <!-- Tabs for switching between Invoice and Customer details -->

        <div v-show="activeTab === 'customer'">
            <h2>Customer Details</h2>

            <WhenVisible data="customer">
                <template #fallback>Loading customer...</template>

                <CustomerDetails :customer="customer" />
            </WhenVisible>
        </div>
    </Modal>
</template>
```

```jsx [React]
import { WhenVisible } from '@inertiajs/react' // [!code --]
import { Modal, WhenVisible } from '@inertiaui/modal-react' // [!code ++]
import { useState } from 'react'

export default function Show({ invoice, customer }) {
    const [activeTab, setActiveTab] = useState('invoice')

    return (
        <Modal>
            <h1>Invoice {invoice.id}</h1>

            {/* Tabs for switching between Invoice and Customer details */}

            <div className={activeTab !== 'customer' ? 'hidden' : ''}>
                <h2>Customer Details</h2>

                <WhenVisible data="customer" fallback={<p>Loading customer...</p>}>
                    <CustomerDetails customer={customer} />
                </WhenVisible>
            </div>
        </Modal>
    )
}
```

:::

See Inertia's [Load When Visible](https://inertiajs.com/docs/v3/data-props/load-when-visible) documentation for more on the `WhenVisible` component.
