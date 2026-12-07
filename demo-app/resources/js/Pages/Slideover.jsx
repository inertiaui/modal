import { Modal } from '@inertiaui/modal-react'

export default function Slideover() {
    return (
        <Modal
            closeButton={false}
            closeExplicitly={true}
            maxWidth="2xl"
            partClasses={{ panel: 'min-h-screen bg-red-100 p-8' }}
            position="left"
            slideover={true}
        >
            <div className="flex justify-between">
                <h2 className="text-lg font-medium text-gray-900">Slideover with Props</h2>
            </div>
        </Modal>
    )
}
