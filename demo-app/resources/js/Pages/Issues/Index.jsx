import { Link } from '@inertiajs/react'

import Container from '../Container'

export default function Index({ scenarios }) {
    return (
        <Container>
            <h2 className="text-lg font-medium text-gray-900">Reported issues</h2>

            <ul className="mt-4 space-y-2">
                {scenarios.map((scenario) => (
                    <li key={scenario.issue}>
                        <Link href={scenario.href} className="text-indigo-600">
                            #{scenario.issue} {scenario.title}
                        </Link>
                    </li>
                ))}
            </ul>
        </Container>
    )
}
