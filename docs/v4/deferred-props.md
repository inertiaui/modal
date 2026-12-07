# Deferred Props

Like regular Inertia pages, a modal may defer a prop, so it loads after the modal has opened. This lets the modal open faster.

In the example below, the invoice opens at once, and its lines load in a second request:

<LiveExample path="/invoices" :height="380" />

## Make a Prop Deferred

Deferring modal props works the same as [deferring page props](https://inertiajs.com/docs/v3/data-props/deferred-props) in Inertia. Use the `defer` method and pass a callback that returns the data. On Laravel Rust, use the `inertia::defer` function. On Laravel Go, use the `inertia.Defer` function, which takes a function that returns the data, such as the `Get` method of a query:

::: code-group

```php [Laravel PHP]
use Inertia\Inertia;

// $invoice is the Invoice model of the route...

return Inertia::modal('Invoices/Show', [
    'invoice' => $invoice,
    'lines' => Inertia::defer(fn () => $invoice->lines),
]);
```

```rust [Laravel Rust]
use inertiaui_modal::{Modal, modal};
use laravel::inertia::{self, props};

use crate::models::{Invoice, InvoiceLine};

pub async fn show(invoice: Invoice) -> Modal {
    let invoice_id = invoice.id;

    modal("Invoices/Show", props! {
        invoice,
        lines => inertia::defer(async move || {
            InvoiceLine::query()
                .filter(InvoiceLine::invoice_id.eq(invoice_id))
                .get()
                .await
        }),
    })
}
```

```go [Laravel Go]
package invoices

import (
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

	lines := model.Query[models.InvoiceLine]().WhereEq("invoice_id", invoice.ID)

	return modal.Render("Invoices/Show", inertia.Props{
		"invoice": invoice,
		"lines":   inertia.Defer(lines.Get),
	})
}
```

:::

Once the modal opens, Inertia Modal requests its deferred props from the modal's URL. Props in the same group load together, with one request per group, as on a regular page. To put props in a group, pass its name as the second argument of `defer` or `inertia.Defer`, or chain the `group` method on Laravel Rust:

::: code-group

```php [Laravel PHP]
return Inertia::modal('Invoices/Show', [
    'invoice' => $invoice,
    'lines' => Inertia::defer(fn () => $invoice->lines),
    'payments' => Inertia::defer(fn () => $invoice->payments, 'billing'),
    'refunds' => Inertia::defer(fn () => $invoice->refunds, 'billing'),
]);
```

```rust [Laravel Rust]
# use inertiaui_modal::{Modal, modal};
# use laravel::inertia::{self, props};
# use crate::models::{Invoice, InvoiceLine, Payment, Refund};
pub async fn show(invoice: Invoice) -> Modal {
    let invoice_id = invoice.id;

    modal("Invoices/Show", props! {
        invoice,
        lines => inertia::defer(async move || {
            InvoiceLine::query()
                .filter(InvoiceLine::invoice_id.eq(invoice_id))
                .get()
                .await
        }),
        payments => inertia::defer(async move || {
            Payment::query()
                .filter(Payment::invoice_id.eq(invoice_id))
                .get()
                .await
        })
        .group("billing"),
        refunds => inertia::defer(async move || {
            Refund::query()
                .filter(Refund::invoice_id.eq(invoice_id))
                .get()
                .await
        })
        .group("billing"),
    })
}
```

```go [Laravel Go]
# package invoices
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
func Show(r *web.Request) *web.Response {
	invoice, err := model.FromRoute[models.Invoice](r, "invoice")
	if err != nil {
		return web.Fail(err)
	}

	lines := model.Query[models.InvoiceLine]().WhereEq("invoice_id", invoice.ID)
	payments := model.Query[models.Payment]().WhereEq("invoice_id", invoice.ID)
	refunds := model.Query[models.Refund]().WhereEq("invoice_id", invoice.ID)

	return modal.Render("Invoices/Show", inertia.Props{
		"invoice":  invoice,
		"lines":    inertia.Defer(lines.Get),
		"payments": inertia.Defer(payments.Get, "billing"),
		"refunds":  inertia.Defer(refunds.Get, "billing"),
	})
}
```

:::

## `Deferred` Component

To render deferred props in your modal, use the `Deferred` component from the Modal package instead of the one from Inertia. Inertia's own component reads the props of the page beneath the modals. Outside a modal, the package's `Deferred` is Inertia's own, so you may import it from the Modal package everywhere:

::: code-group

```vue [Vue]
<script setup>
import { Deferred } from '@inertiajs/vue3' // [!code --]
import { Deferred, Modal } from '@inertiaui/modal-vue' // [!code ++]

defineProps({
    invoice: Object,
    lines: Array,
})
</script>

<template>
    <Modal>
        <h1>Invoice {{ invoice.id }}</h1>

        <Deferred data="lines">
            <template #fallback>Loading invoice lines...</template>

            <InvoiceLines :lines="lines" />
        </Deferred>
    </Modal>
</template>
```

```jsx [React]
import { Deferred } from '@inertiajs/react' // [!code --]
import { Deferred, Modal } from '@inertiaui/modal-react' // [!code ++]

export default function Show({ invoice, lines }) {
    return (
        <Modal>
            <h1>Invoice {invoice.id}</h1>

            <Deferred data="lines" fallback={<p>Loading invoice lines...</p>}>
                <InvoiceLines lines={lines} />
            </Deferred>
        </Modal>
    )
}
```

:::

See Inertia's [Deferred Props](https://inertiajs.com/docs/v3/data-props/deferred-props) documentation for more on the `Deferred` component.
