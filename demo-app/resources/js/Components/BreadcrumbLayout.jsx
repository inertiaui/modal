import { Link } from '@inertiajs/react'

import Container from '../Pages/Container'

export default function BreadcrumbLayout({ breadcrumbs = [], children }) {
    return (
        <Container>
            <Link href="/issues" className="text-sm text-indigo-600">
                All issues
            </Link>

            <h2 className="mt-2 text-lg font-medium text-gray-900">#305 Layout props a page sets with setLayoutProps()</h2>

            <p data-testid="breadcrumbs" className="mt-2 text-sm text-gray-500">
                {breadcrumbs.join(' / ')}
            </p>

            {children}
        </Container>
    )
}
