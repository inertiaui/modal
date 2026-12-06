export default function BrokenPage() {
    window.brokenPageRenders = (window.brokenPageRenders ?? 0) + 1

    throw new Error('This page fails to render.')
}
