import { createInertiaUiTheme } from '@inertiaui/docs-theme'
import { inBrowser, useRoute } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import { h, nextTick, onMounted, watch } from 'vue'

import DemoMedia from './DemoMedia.vue'
import LiveExample from './LiveExample.vue'
import VersionBanner from './VersionBanner.vue'

import '@inertiaui/docs-theme/base.css'

export default createInertiaUiTheme(DefaultTheme, {
    codeGroupStorageKey: 'inertiauiModalCodeGroupTab',
    useRoute,
    enhanceApp({ app }) {
        app.component('DemoMedia', DemoMedia)
        app.component('LiveExample', LiveExample)
    },
    Layout() {
        return h(DefaultTheme.Layout, null, {
            'doc-before': () => h(VersionBanner),
        })
    },

    setup() {
        if (!inBrowser) {
            return
        }

        const route = useRoute()

        function updateVersionLabel() {
            const path = route.path
            let label = 'v4'
            if (path.includes('/v3/')) label = 'v3'
            else if (path.includes('/v2/')) label = 'v2'
            else if (path.includes('/v0/')) label = 'v0'

            const el = [...document.querySelectorAll('.VPNavBarMenuGroup .text')].find((element) =>
                ['v4', 'v3', 'v2', 'v0'].includes(element.textContent.trim()),
            )
            if (el) {
                el.textContent = label
            }
        }

        onMounted(() => {
            nextTick(() => {
                updateVersionLabel()
            })
        })

        watch(
            () => route.path,
            () => {
                nextTick(() => {
                    updateVersionLabel()
                })
            },
        )
    },
})
