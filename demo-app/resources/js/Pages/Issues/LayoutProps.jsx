import { setLayoutProps } from '@inertiajs/react'
import { ModalLink } from '@inertiaui/modal-react'

import BreadcrumbLayout from '../../Components/BreadcrumbLayout'

export default function LayoutProps({ team }) {
    setLayoutProps({ breadcrumbs: ['Teams', team] })

    return (
        <ModalLink
            href="/issues/305/modal"
            data-testid="open-modal"
            className="mt-4 inline-block rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
        >
            Open modal
        </ModalLink>
    )
}

LayoutProps.layout = BreadcrumbLayout
