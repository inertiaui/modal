import { test as base, expect, type Page } from '@playwright/test'

// The scenarios of demo-app/tests/Browser/IssuesTest.php, against the pages that the example app
// serves with Laravel Rust instead of demo-app/routes/issues.php.

// Fails a test when the page throws, such as a component that can't read what Laravel Rust sent.
const test = base.extend<{ pageErrors: void }>({
    pageErrors: [
        async ({ page }, use) => {
            const errors: Error[] = []
            page.on('pageerror', (error) => errors.push(error))
            await use()
            expect(errors).toEqual([])
        },
        { auto: true },
    ],
})

const modal = (page: Page, index = 0) => page.locator(`.im-dialog[data-inertiaui-modal-index="${index}"]`)

const entered = (page: Page, index = 0) => modal(page, index).locator('div[data-inertiaui-modal-entered="true"]')

async function openModal(page: Page, path: string) {
    await page.goto(path)
    await page.getByTestId('open-modal').click()
    await expect(entered(page)).toBeVisible()
}

test('loads more items of an InfiniteScroll prop in a modal (#156)', async ({ page }) => {
    await openModal(page, '/issues/156')

    // The example app serves 12 users, 4 per page, so scrolling to the end loads all three pages
    await expect
        .poll(async () => {
            await page.getByTestId('scroll-user').last().scrollIntoViewIfNeeded()

            return page.getByTestId('scroll-user').count()
        })
        .toBe(12)

    await expect(page.getByTestId('scroll-user').last()).toHaveText('User 12')
    await expect(page).toHaveURL('/issues/156')
})

test('replaces the modal when the server marks the response with replace() (#184)', async ({ page }) => {
    await openModal(page, '/issues/184')
    await expect(modal(page)).toContainText('Modal step-1')

    await page.getByTestId('next-step-1').click()
    await expect(modal(page)).toContainText('Modal step-2')

    await page.getByTestId('next-step-2').click()
    await expect(modal(page)).toContainText('Modal step-3')

    await expect(modal(page, 1)).toHaveCount(0)
    await expect(page.locator('.im-dialog')).toHaveCount(1)
})

test('updates the URL for nested navigate modals and closes them with Back (#195)', async ({ page }) => {
    await openModal(page, '/issues/195')
    await expect(page).toHaveURL('/issues/195/1')

    await page.getByTestId('next-step-1').click()
    await expect(entered(page, 1)).toBeVisible()
    await expect(page).toHaveURL('/issues/195/2')

    await page.goBack()
    await expect(modal(page, 1)).toHaveCount(0)
    await expect(entered(page)).toBeVisible()
    await expect(page).toHaveURL('/issues/195/1')

    await page.goBack()
    await expect(modal(page)).toHaveCount(0)
    await expect(page).toHaveURL('/issues/195')
})

test('opens the modal of a direct visit on top of the page at its base URL (#215)', async ({ page }) => {
    await page.goto('/issues/215/modal')

    await expect(entered(page)).toBeVisible()
    await expect(modal(page)).toContainText('Modal direct')
    await expect(page.getByText('#215 Visiting a modal URL directly')).toBeAttached()
    await expect(page).toHaveURL('/issues/215/modal')

    await modal(page).locator('.im-close-button').click()

    await expect(modal(page)).toHaveCount(0)
    await expect(page).toHaveURL('/issues/215')
})

test('keeps the modal open on validation errors and closes it when the server says so (#228)', async ({ page }) => {
    await openModal(page, '/issues/228')

    await modal(page).getByRole('button', { name: 'Create' }).click()
    await expect(page.getByTestId('name-error')).toBeVisible()
    await expect(entered(page)).toBeVisible()

    await modal(page).locator('input[name="name"]').fill('Report')
    await modal(page).getByRole('button', { name: 'Create' }).click()

    await expect(modal(page)).toHaveCount(0)
    await expect(page.getByText('Created Report')).toBeVisible()
    await expect(page).toHaveURL('/issues/228')
})

test('renders the page a modal request redirects to, with its props (#263)', async ({ page }) => {
    await page.goto('/issues/263')
    await page.getByTestId('open-modal').click()

    await expect(page.getByText('Your session expired, please try again.')).toBeVisible()
    await expect(page.locator('.im-dialog')).toHaveCount(0)
    await expect(page).toHaveURL('/issues/263')
})

test('shows the error dialog when a modal request fails (#285)', async ({ page }) => {
    await page.goto('/issues/285')
    await page.getByTestId('open-modal').click()

    await expect(page.locator('#inertia-error-dialog')).toBeAttached()
    await expect(page.locator('.im-dialog')).toHaveCount(0)
})

test('keeps once props when a modal reloads (#294)', async ({ page }) => {
    await openModal(page, '/issues/294')

    const token = await page.getByTestId('token-once').textContent()
    const random = await page.getByTestId('random-once').textContent()

    await page.getByTestId('reload-once').click()

    await expect(page.getByTestId('random-once')).not.toHaveText(random!)
    await expect(page.getByTestId('token-once')).toHaveText(token!)
})

test('reloads only the top modal of nested modals (#298)', async ({ page }) => {
    await openModal(page, '/issues/298')
    await page.getByTestId('next-parent').click()
    await expect(entered(page, 1)).toBeVisible()

    const parent = await page.getByTestId('random-parent').textContent()
    const child = await page.getByTestId('random-child').textContent()

    await page.getByTestId('reload-child').click()

    await expect(page.getByTestId('random-child')).not.toHaveText(child!)
    await expect(page.getByTestId('random-parent')).toHaveText(parent!)
    await expect(modal(page, 0)).toContainText('Modal parent')
    await expect(modal(page, 1)).toContainText('Modal child')
})

test('reloads the parent and base page with server-built stack-wide options (#343)', async ({ page }) => {
    await openModal(page, '/issues/343')
    const parent = await page.getByTestId('random-parent').textContent()
    const count = await page.getByTestId('count').textContent()

    await page.getByTestId('next-parent').click()
    await expect(entered(page, 1)).toBeVisible()
    await modal(page, 1).locator('.im-close-button').click()

    await expect(modal(page, 1)).toHaveCount(0)
    await expect(page.getByTestId('random-parent')).not.toHaveText(parent!)
    await expect(page.getByTestId('count')).not.toHaveText(count!)
    await expect(page.getByTestId('next-parent')).toBeAttached()
    await expect(page).toHaveURL('/issues/343')
})

for (const status of [404, 403]) {
    test(`handles a ${status} reload with only 404 configured for closing (#343)`, async ({ page }) => {
        await openModal(page, '/issues/343')
        const count = await page.getByTestId('count').textContent()
        await page.getByTestId('next-parent').click()
        await expect(entered(page, 1)).toBeVisible()
        await page.route('**/issues/343/parent', (route) => route.fulfill({ status, contentType: 'text/plain', body: 'Unavailable' }))

        await modal(page, 1).locator('.im-close-button').click()

        await expect(modal(page, 1)).toHaveCount(0)
        await expect(modal(page)).toHaveCount(status === 404 ? 0 : 1)
        await expect(page.getByTestId('count')).not.toHaveText(count!)
        await expect(page.locator('#inertia-error-dialog')).toHaveCount(status === 404 ? 0 : 1)
        await expect(page).toHaveURL('/issues/343')
    })
}
