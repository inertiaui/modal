import { Modal, ModalLink } from '@inertiaui/modal-react'

export default function StepModal({ name, random, token, next, navigate }) {
    return (
        <Modal>
            {({ reload }) => (
                <>
                    <h2 className="text-lg font-medium text-gray-900">Modal {name}</h2>

                    {random && (
                        <p>
                            Random: <span data-testid={`random-${name}`}>{random}</span>
                        </p>
                    )}

                    {token && (
                        <p>
                            Once token: <span data-testid={`token-${name}`}>{token}</span>
                        </p>
                    )}

                    <div className="mt-4 flex gap-2">
                        {random && (
                            <button type="button" data-testid={`reload-${name}`} onClick={() => reload()}>
                                Reload {name}
                            </button>
                        )}

                        {next && (
                            <ModalLink href={next} navigate={navigate} data-testid={`next-${name}`}>
                                Next
                            </ModalLink>
                        )}
                    </div>
                </>
            )}
        </Modal>
    )
}
