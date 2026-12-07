// Keeps the example app's history in memory. Visits and modals replace the iframe's history entry instead of
// pushing new ones, so the browser's Back button keeps working for the docs page around the example. The
// docs page shows its own Back, Forward, and Reload buttons, which send their commands with postMessage.

const replaceState = History.prototype.replaceState.bind(history)

// The example app's URLs start at the root, such as /users, and replaceState puts them in the iframe's address.
const currentPath = () => location.pathname + location.search

// Start at the path the docs page asks for, so the first page replaces this entry instead of adding one.
replaceState(null, '', new URLSearchParams(location.search).get('path') ?? '/')

// The entries keep their own copy of the state, as Safari returns null for history.state inside an iframe.
const entries = [{ state: null, url: location.href }]
let index = 0

Object.defineProperty(history, 'state', { configurable: true, get: () => entries[index].state })

function entry(state) {
    return { state: structuredClone(state ?? null), url: location.href }
}

function report() {
    parent.postMessage({ playground: 'location', path: currentPath(), back: index > 0, forward: index < entries.length - 1 }, location.origin)
}

/**
 * Load the current URL again, like a refresh in the browser. The playground is one HTML file,
 * so it gets the path to render in the query string.
 */
function reload() {
    location.replace(`${import.meta.env.BASE_URL}?path=${encodeURIComponent(currentPath())}`)
}

history.pushState = (state, unused, url) => {
    replaceState(state, unused, url)
    entries.splice(index + 1, Infinity, entry(state))
    index = entries.length - 1
    report()
}

history.replaceState = (state, unused, url) => {
    replaceState(state, unused, url)
    entries[index] = entry(state)
    report()
}

// Like the browser, traverse in a later task, and fire popstate once the entry is current.
history.go = (delta = 0) => {
    setTimeout(() => {
        if (delta === 0) {
            return reload()
        }

        const target = index + delta

        if (target < 0 || target >= entries.length) {
            return
        }

        index = target
        replaceState(entries[index].state, '', entries[index].url)
        window.dispatchEvent(new PopStateEvent('popstate', { state: history.state }))
        report()
    })
}

history.back = () => history.go(-1)
history.forward = () => history.go(1)

window.addEventListener('message', (event) => {
    if (event.origin !== location.origin || event.source !== parent) {
        return
    }

    if (event.data?.playground === 'back') {
        history.back()
    } else if (event.data?.playground === 'forward') {
        history.forward()
    } else if (event.data?.playground === 'reload') {
        reload()
    } else if (event.data?.playground === 'theme') {
        document.documentElement.classList.toggle('dark', event.data.dark)
    }
})

addEventListener('load', report)
