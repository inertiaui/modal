import { Modal, ModalLink } from '@inertiaui/modal-react'
import { useState } from 'react'

import Container from './Container'

const links = ['Dashboard', 'Orders', 'Products', 'Customers', 'Reports', 'Settings']
const items = Array.from({ length: 30 }, (_, index) => `Notification ${index + 1}`)
const tags = ['Laravel', 'Inertia', 'Vue', 'React', 'Tailwind', 'Pest', 'Vite', 'PHP', 'Rust', 'TypeScript']

const linkClasses = 'rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600'

const keepOpen = ({ reason }) => reason !== 'swipe'

export default function Gestures() {
    const [events, setEvents] = useState([])

    function log(event) {
        setEvents((current) => {
            window.gestureEvents = [...current, event]

            return window.gestureEvents
        })
    }

    const logClose = ({ reason }) => log(`close:${reason}`)
    const logPrevented = ({ reason, preventedBy }) => log(`prevented:${reason}:${preventedBy}`)

    return (
        <>
            <Container>
                <h2 className="text-lg font-medium text-gray-900">Gestures</h2>

                <p className="mt-1 text-sm text-gray-500">
                    Swipe a slideover toward its edge to close it. On a phone, the sheets come up from the bottom, and swipe down.
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                    <ModalLink href="#menu" slideover data-testid="open-right" className={linkClasses} onClose={logClose}>
                        Right slideover
                    </ModalLink>

                    <ModalLink href="#menu" slideover position="left" data-testid="open-left" className={linkClasses} onClose={logClose}>
                        Left slideover
                    </ModalLink>

                    <ModalLink href="#notifications" slideover position="bottom" data-testid="open-bottom" className={linkClasses} onClose={logClose}>
                        Bottom slideover
                    </ModalLink>

                    <ModalLink href="#notifications" slideover position="top" data-testid="open-top" className={linkClasses} onClose={logClose}>
                        Top slideover
                    </ModalLink>

                    <ModalLink href="#menu" slideover closeExplicitly data-testid="open-explicit" className={linkClasses} onClosePrevented={logPrevented}>
                        Close explicitly
                    </ModalLink>

                    <ModalLink href="#menu" slideover beforeClose={keepOpen} data-testid="open-kept" className={linkClasses} onClosePrevented={logPrevented}>
                        Kept open by beforeClose
                    </ModalLink>

                    <ModalLink href="#menu" slideover swipeToClose={false} data-testid="open-no-swipe" className={linkClasses}>
                        Without swipeToClose
                    </ModalLink>

                    <ModalLink href="#sheet" sheetBelow="sm" data-testid="open-sheet" className={linkClasses} onClose={logClose}>
                        Sheet below sm
                    </ModalLink>

                    <ModalLink href="#article" sheetBelow="sm" data-testid="open-sheet-outside" className={linkClasses} onClose={logClose}>
                        Sheet that scrolls outside
                    </ModalLink>

                    <ModalLink href="#menu" slideover sheetBelow="md" data-testid="open-slideover-sheet" className={linkClasses} onClose={logClose}>
                        Slideover, sheet below md
                    </ModalLink>

                    <ModalLink href="#sheet" fullscreenBelow="sm" sheetBelow="md" data-testid="open-fullscreen-sheet" className={linkClasses}>
                        Fullscreen below sm, sheet below md
                    </ModalLink>
                </div>

                <p className="mt-4 text-sm text-gray-500">
                    Events: <span data-testid="events">{events.join(', ')}</span>
                </p>
            </Container>

            <Modal name="menu" title="Menu" description="Swipe toward the edge to close.">
                {({ config, close }) => (
                    <>
                        <nav className="grid gap-1">
                            {links.map((link) => (
                                <a key={link} href="#" className="rounded-md px-2 py-1.5 text-sm hover:bg-gray-100" onClick={(event) => event.preventDefault()}>
                                    {link}
                                </a>
                            ))}
                        </nav>

                        <div data-testid="tags" className="mt-4 flex gap-2 overflow-x-auto pb-2">
                            {tags.map((tag) => (
                                <span key={tag} className="shrink-0 rounded-full bg-gray-100 px-3 py-1 text-sm">
                                    {tag}
                                </span>
                            ))}
                        </div>

                        <label className="mt-4 block text-sm font-medium">
                            Search <input name="search" className="mt-1 block w-full rounded-md border px-3 py-1.5" />
                        </label>

                        <div className="mt-4 flex justify-end gap-2">
                            <ModalLink
                                href="#details"
                                slideover={config.slideover}
                                position={config.position}
                                className="rounded-md border px-3 py-1.5 text-sm"
                            >
                                Open details
                            </ModalLink>
                            <button type="button" className="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" onClick={close}>
                                Done
                            </button>
                        </div>
                    </>
                )}
            </Modal>

            <Modal name="details" title="Details">
                <p className="text-sm text-gray-500">Swipe this one away to see the menu beneath move back.</p>
            </Modal>

            <Modal name="notifications" title="Notifications" description="Swipe toward the edge to close.">
                <ul className="divide-y divide-gray-100 text-sm">
                    {items.map((item) => (
                        <li key={item} className="py-2">
                            {item}
                        </li>
                    ))}
                </ul>
            </Modal>

            <Modal
                name="sheet"
                title="Share"
                description="As a sheet, swipe down to close. Fullscreen, use the close button."
                scroll="inside"
                footer={({ close, config }) => (
                    <div className="flex justify-end gap-2">
                        <ModalLink href="#details" sheetBelow={config.sheetBelow} className="rounded-md border px-3 py-1.5 text-sm">
                            Open another sheet
                        </ModalLink>
                        <button type="button" className="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" onClick={close}>
                            Send
                        </button>
                    </div>
                )}
            >
                <label className="block text-sm font-medium">
                    Message <input name="message" className="mt-1 block w-full rounded-md border px-3 py-1.5" />
                </label>

                <ul className="mt-4 divide-y divide-gray-100 text-sm">
                    {items.map((item) => (
                        <li key={item} className="py-2">
                            {item}
                        </li>
                    ))}
                </ul>
            </Modal>

            <Modal name="article">
                <h2 className="text-lg font-semibold">Release notes</h2>
                {items.map((item) => (
                    <p key={item} className="mt-3 text-sm text-gray-500">
                        {item}: the panel itself scrolls once the sheet reaches its max height.
                    </p>
                ))}
            </Modal>
        </>
    )
}
