// Slows the page's clock by window.__SLOW__, so the recorder can capture every frame of a real-time interaction.
// CDP's Animation.setPlaybackRate slows CSS transitions and animations by the same factor. The playground answers
// its requests in the page, so its latency follows this clock too.
;(() => {
    const S = window.__SLOW__ || 1
    if (S === 1) return
    const perfNow = performance.now.bind(performance)
    const base = perfNow()
    const RealDate = Date
    const dateBase = RealDate.now()
    const scaled = (t) => base + (t - base) / S
    performance.now = () => scaled(perfNow())
    class VirtualDate extends RealDate {
        constructor(...args) {
            if (args.length === 0) super(dateBase + (perfNow() - base) / S)
            else super(...args)
        }
        static now() {
            return dateBase + (perfNow() - base) / S
        }
    }
    window.Date = VirtualDate
    const setTimeoutReal = window.setTimeout.bind(window)
    const setIntervalReal = window.setInterval.bind(window)
    window.setTimeout = (fn, ms = 0, ...args) => setTimeoutReal(fn, ms * S, ...args)
    window.setInterval = (fn, ms = 0, ...args) => setIntervalReal(fn, ms * S, ...args)
    const rafReal = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (callback) => rafReal((timestamp) => callback(scaled(timestamp)))
    // Event times follow the same clock, so the page measures a swipe's speed as it would at real time.
    const timeStampReal = Object.getOwnPropertyDescriptor(Event.prototype, 'timeStamp').get
    Object.defineProperty(Event.prototype, 'timeStamp', {
        configurable: true,
        get() {
            return scaled(timeStampReal.call(this))
        },
    })
})()
