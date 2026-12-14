import { Link, router } from '@inertiajs/react'
import { ModalLink } from '@inertiaui/modal-react'
import { useState } from 'react'

import Container from '../Container'

export default function Scenario({ issue, title, links, count, stamp, post }) {
    const [clicks, setClicks] = useState(0)

    return (
        <Container>
            <Link href="/issues" className="text-sm text-indigo-600">
                All issues
            </Link>

            <h2 className="mt-2 text-lg font-medium text-gray-900">
                #{issue} {title}
            </h2>

            <div className="mt-4 flex gap-2">
                {links.map((link) => (
                    <ModalLink
                        key={link.href}
                        {...link.attrs}
                        href={link.href}
                        data-testid={link.testid}
                        className="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                    >
                        {link.label}
                    </ModalLink>
                ))}

                <button type="button" data-testid="page-button" className="rounded-md bg-gray-200 px-2 py-1 text-xs" onClick={() => setClicks(clicks + 1)}>
                    Page button clicked {clicks} times
                </button>

                {post && (
                    <button type="button" data-testid="page-post" className="rounded-md bg-gray-200 px-2 py-1 text-xs" onClick={() => router.post(post)}>
                        Submit page form
                    </button>
                )}
            </div>

            {count && (
                <p data-testid="count" className="mt-4 text-sm">
                    {count}
                </p>
            )}

            {stamp && (
                <p data-testid="stamp" className="mt-1 text-sm">
                    {stamp}
                </p>
            )}

            <div id="scenario-portal" data-testid="scenario-portal" className="mt-4"></div>
        </Container>
    )
}
