<script setup>
import { Modal, ModalLink, useModalStack, visitModal } from '@inertiaui/modal-vue'
import { ref } from 'vue'

import DraftToast from '../Components/DraftToast.vue'
import Container from './Container.vue'

const props = defineProps({ editVisit: Object })
const { closeAll } = useModalStack()

const prevented = ref([])
const members = ref(['Ann', 'Ben'])
const toast = ref(false)

const linkClass = 'rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600'

function logPrevented({ reason, preventedBy }) {
    prevented.value.push(`${reason}:${preventedBy}`)
}

function openFromServer() {
    visitModal('#profile', { ...props.editVisit, onClosePrevented: logPrevented })
}

function confirmRemoval(name) {
    visitModal('#remove', { props: { name }, config: { finalFocus: '#dismissal-heading' } })
}

function remove(name, close) {
    members.value = members.value.filter((member) => member !== name)
    close()
}
</script>

<template>
    <Container>
        <h2 id="dismissal-heading" tabindex="-1" class="text-lg font-medium text-gray-900">Dismissal and Focus</h2>

        <div class="mt-4 flex flex-wrap gap-2">
            <ModalLink href="#profile" data-testid="open-profile" :class="linkClass" @close-prevented="logPrevented">Default</ModalLink>
            <ModalLink href="#profile" :close-on-escape="false" data-testid="open-no-escape" :class="linkClass" @close-prevented="logPrevented">
                Escape turned off
            </ModalLink>
            <ModalLink href="#profile" :close-on-click-outside="false" data-testid="open-no-outside" :class="linkClass" @close-prevented="logPrevented">
                Outside clicks turned off
            </ModalLink>
            <ModalLink href="#profile" close-explicitly data-testid="open-explicit" :class="linkClass" @close-prevented="logPrevented">
                Close explicitly
            </ModalLink>
            <ModalLink href="#profile" :before-close="() => false" data-testid="open-guarded" :class="linkClass" @close-prevented="logPrevented">
                Before close cancels
            </ModalLink>
            <ModalLink href="#profile" initial-focus="#email" data-testid="open-initial-focus" :class="linkClass">Focus the email field</ModalLink>
            <ModalLink href="#profile" :blocking="false" data-testid="open-non-blocking" :class="linkClass">Non-blocking</ModalLink>
            <button type="button" data-testid="open-server-visit" :class="linkClass" @click="openFromServer">Configured on the server</button>
        </div>

        <ul class="mt-6 divide-y text-sm">
            <li v-for="member in members" :key="member" :data-testid="`member-${member}`" class="flex justify-between py-2">
                {{ member }}
                <button type="button" :data-testid="`remove-${member}`" class="text-red-600" @click="confirmRemoval(member)">Remove</button>
            </li>
        </ul>

        <p class="mt-6 text-sm text-gray-500">
            Prevented: <span data-testid="prevented-log">{{ prevented.join(', ') }}</span>
        </p>
    </Container>

    <Modal name="profile" @close="toast = false" v-slot="{ close }">
        <h2 class="text-lg font-semibold">Edit profile</h2>

        <label class="mt-4 block text-sm font-medium"
            >Name <input id="name" value="Ann" autofocus class="mt-1 block w-full rounded-md border px-3 py-1.5"
        /></label>
        <label class="mt-4 block text-sm font-medium"
            >Email <input id="email" value="ann@example.com" class="mt-1 block w-full rounded-md border px-3 py-1.5"
        /></label>

        <div class="mt-4 flex justify-end gap-2">
            <ModalLink href="#nested" final-focus="#dismissal-heading" data-testid="open-nested" class="rounded-md border px-3 py-1.5 text-sm"
                >Open nested modal</ModalLink
            >
            <button type="button" data-testid="save-draft" class="rounded-md border px-3 py-1.5 text-sm" @click="toast = true">Save draft</button>
            <button type="button" class="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" @click="close">Done</button>
        </div>

        <DraftToast v-if="toast" @undo="toast = false" />
    </Modal>

    <Modal name="nested" max-width="sm" v-slot="{ close }">
        <h2 class="text-lg font-semibold">Nested modal</h2>

        <div class="mt-4 flex justify-end gap-2">
            <button type="button" data-testid="close-all" class="rounded-md border px-3 py-1.5 text-sm" @click="closeAll()">Close all</button>
            <button type="button" data-testid="close-nested" class="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" @click="close">Done</button>
        </div>
    </Modal>

    <Modal name="remove" max-width="sm" v-slot="{ name, close }">
        <h2 class="text-lg font-semibold">Remove {{ name }}?</h2>

        <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="rounded-md border px-3 py-1.5 text-sm" @click="close">Cancel</button>
            <button type="button" data-testid="confirm-remove" class="rounded-md bg-red-600 px-3 py-1.5 text-sm text-white" @click="remove(name, close)">
                Remove
            </button>
        </div>
    </Modal>
</template>
