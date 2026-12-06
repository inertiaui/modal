import { InfiniteScroll, Modal } from '@inertiaui/modal-react'

export default function InfiniteScrollModal({ users }) {
    return (
        <Modal>
            <h2 className="text-lg font-medium text-gray-900">Users</h2>

            <InfiniteScroll data="users">
                {users.data.map((user) => (
                    <div key={user.id} data-testid="scroll-user" className="h-40 border-b py-2">
                        {user.name}
                    </div>
                ))}
            </InfiniteScroll>
        </Modal>
    )
}
