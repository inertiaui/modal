import { Modal, ModalLink } from '@inertiaui/modal-react'
import { useState } from 'react'

import Container from './Container'

const filters = ['In stock', 'On sale', 'Free shipping', 'New arrivals']
const advanced = ['Brand', 'Color', 'Size', 'Material', 'Min price', 'Max price', 'Rating', 'Seller', 'Warehouse', 'Delivery date', 'Warranty', 'Origin']
const sections = ['Introduction', 'Background', 'What we built', 'How it works', 'What we learned', 'Next steps']
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const linkClasses = 'rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600'

export default function ModalSizes() {
    const [entered, setEntered] = useState(0)

    function afterEnter() {
        setEntered((count) => count + 1)
        window.afterEnterTimes = [...(window.afterEnterTimes ?? []), performance.now()]
    }

    return (
        <>
            <Container>
                <h2 className="text-lg font-medium text-gray-900">Modal Sizes</h2>

                <p className="mt-1 text-sm text-gray-500">Slideovers on every side, modals that fill the screen, and the full width.</p>

                <div className="mt-4 flex flex-wrap gap-2">
                    <ModalLink href="#filters" slideover position="bottom" data-testid="open-bottom" className={linkClasses}>
                        Bottom slideover
                    </ModalLink>

                    <ModalLink href="#news" slideover position="top" data-testid="open-top" className={linkClasses}>
                        Top slideover
                    </ModalLink>

                    <ModalLink href="#invite" slideover position="left" data-testid="open-left" className={linkClasses}>
                        Left slideover
                    </ModalLink>

                    <ModalLink href="#editor" fullscreen data-testid="open-fullscreen" className={linkClasses}>
                        Fullscreen
                    </ModalLink>

                    <ModalLink href="#invite" fullscreenBelow="md" data-testid="open-fullscreen-below" className={linkClasses}>
                        Fullscreen below md
                    </ModalLink>

                    <ModalLink href="#report" maxWidth="full" data-testid="open-full-width" className={linkClasses}>
                        Full width
                    </ModalLink>

                    <ModalLink href="#invite" data-testid="open-entered" className={linkClasses} onAfterEnter={afterEnter}>
                        Count after-enter
                    </ModalLink>
                </div>

                <p className="mt-4 text-sm text-gray-500">
                    Entered: <span data-testid="entered-count">{entered}</span>
                </p>
            </Container>

            <Modal
                name="filters"
                title="Filters"
                description="Narrow down the products in this list."
                footer={({ close }) => (
                    <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                        <ModalLink href="#reset" className="rounded-md border px-3 py-1.5 text-center text-sm">
                            Reset filters
                        </ModalLink>
                        <ModalLink href="#advanced" slideover position="bottom" className="rounded-md border px-3 py-1.5 text-center text-sm">
                            More filters
                        </ModalLink>
                        <button type="button" className="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" onClick={close}>
                            Apply
                        </button>
                    </div>
                )}
            >
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {filters.map((filter) => (
                        <label key={filter} className="flex items-center gap-2 text-sm">
                            <input type="checkbox" className="rounded border-gray-300" /> {filter}
                        </label>
                    ))}
                </div>
            </Modal>

            <Modal
                name="advanced"
                title="More filters"
                description="Every filter this list supports."
                footer={({ close }) => (
                    <div className="flex justify-end">
                        <button type="button" className="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" onClick={close}>
                            Done
                        </button>
                    </div>
                )}
            >
                <div className="grid gap-4 sm:grid-cols-2">
                    {advanced.map((field) => (
                        <label key={field} className="block text-sm font-medium">
                            {field}
                            <input name={field} className="mt-1 block w-full rounded-md border-gray-300 px-3 py-1.5 text-sm" />
                        </label>
                    ))}
                </div>
            </Modal>

            <Modal
                name="reset"
                maxWidth="sm"
                title="Reset filters?"
                description="This clears every filter you picked."
                footer={({ close }) => (
                    <>
                        <button type="button" className="rounded-md border px-3 py-1.5 text-sm" onClick={close}>
                            Cancel
                        </button>
                        <button type="button" className="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" onClick={close}>
                            Reset
                        </button>
                    </>
                )}
            />

            <Modal
                name="news"
                title="What's new"
                description="Version 4.0 is out, with slideovers on every side of the screen."
                footer={({ close }) => (
                    <div className="flex justify-end">
                        <button type="button" className="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" onClick={close}>
                            Got it
                        </button>
                    </div>
                )}
            >
                <p className="text-sm">Open a slideover from the top or bottom, fill the screen with a modal, or let it fill the screen on phones only.</p>
            </Modal>

            <Modal
                name="editor"
                scroll="inside"
                title="New post"
                description="Write a post for the team blog."
                footer={({ close }) => (
                    <>
                        <button type="button" className="rounded-md border px-3 py-1.5 text-sm" onClick={close}>
                            Cancel
                        </button>
                        <button type="button" className="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" onClick={close}>
                            Publish
                        </button>
                    </>
                )}
            >
                <form id="post-form" className="space-y-6" onSubmit={(event) => event.preventDefault()}>
                    <label className="block text-sm font-medium">
                        Title <input defaultValue="Shipping 4.0" className="mt-1 block w-full rounded-md border-gray-300 px-3 py-1.5" />
                    </label>

                    {sections.map((section) => (
                        <section key={section}>
                            <h3 className="text-sm font-semibold">{section}</h3>
                            <textarea rows={5} className="mt-1 block w-full rounded-md border-gray-300 px-3 py-1.5 text-sm" />
                        </section>
                    ))}
                </form>
            </Modal>

            <Modal
                name="invite"
                title="Invite member"
                description="They get an email with a link to join Acme."
                footer={({ close }) => (
                    <>
                        <button type="button" className="rounded-md border px-3 py-1.5 text-sm" onClick={close}>
                            Cancel
                        </button>
                        <button type="button" className="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" onClick={close}>
                            Send invite
                        </button>
                    </>
                )}
            >
                <label className="block text-sm font-medium">
                    Email <input defaultValue="esther@example.com" className="mt-1 block w-full rounded-md border-gray-300 px-3 py-1.5" />
                </label>
            </Modal>

            <Modal name="report" title="Monthly report" description="Orders and revenue per month.">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead>
                            <tr className="border-b">
                                <th className="py-2 pr-4 font-medium">Metric</th>
                                {months.map((month) => (
                                    <th key={month} className="py-2 pr-4 font-medium">
                                        {month}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            <tr className="border-b">
                                <td className="py-2 pr-4">Orders</td>
                                {months.map((month, index) => (
                                    <td key={month} className="py-2 pr-4">
                                        {120 + index * 7}
                                    </td>
                                ))}
                            </tr>
                            <tr>
                                <td className="py-2 pr-4">Revenue</td>
                                {months.map((month, index) => (
                                    <td key={month} className="py-2 pr-4">
                                        ${(4200 + index * 310).toLocaleString('en-US')}
                                    </td>
                                ))}
                            </tr>
                        </tbody>
                    </table>
                </div>
            </Modal>
        </>
    )
}
