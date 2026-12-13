import { expect, test, type Page } from '@playwright/test'
import { button, signIn } from './steps.js'

async function refocus(page: Page, view: string) {
  const checked = page.waitForResponse(response => response.url().endsWith('/auth/workspaces/' + view))
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await checked
}

test('an owner losing one grant on refocus cannot keep seeing that gym’s applicants', async ({ page }) => {
  await signIn(page, 'owner2')
  const picker = page.getByRole('combobox', { name: 'Active gym' })
  await expect(picker.getByRole('option')).toHaveCount(2)
  const removed = await picker.inputValue()
  await page.getByRole('link', { name: 'Hiring' }).click()
  await expect(page.getByText('Anya Roy')).toBeVisible()

  // The API test revokes a real grant. Here simulate its two read responses without
  // mutating owner2's shared Playwright fixtures or introducing a test-only route.
  await page.route('**/api/v1/auth/workspaces/owner', async route => {
    const response = await route.fetch()
    const account = await response.json()
    const gymIds = account.gymIds.filter((id: string) => id !== removed)
    await route.fulfill({ response, json: { ...account, gymIds } })
  })
  await page.route('**/api/v1/owner/gyms', async route => {
    const response = await route.fetch()
    const list = await response.json()
    const items = list.items.filter((gym: { id: string }) => gym.id !== removed)
    await route.fulfill({ response, json: { ...list, items } })
  })
  await refocus(page, 'owner')
  await expect(page.getByText('Anya Roy')).toHaveCount(0)
  // Keep the operator in control of which branch to open next.
  await expect(page.getByText(/This gym is unavailable/)).toBeVisible()
  await expect(picker.getByRole('option', { name: /Summit Loop/ })).toHaveCount(0)
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: 'test-results/revoked-gym.png', fullPage: true })
  await picker.selectOption({ label: 'Cedar Steps · East Park' })
  await expect(page.getByText(/Verify this gym/)).toBeVisible()
})

test('a shared browser switches personal history on refocus and drops it after logout', async ({ page, context }) => {
  // Exercise the focus fallback independently of cross-window notifications.
  await page.addInitScript(() => { Reflect.deleteProperty(window, 'BroadcastChannel') })
  await signIn(page, 'member4')
  await page.getByRole('link', { name: 'My memberships' }).click()
  await expect(page.getByRole('article', { name: 'Lime Yard' })).toContainText('Active')
  const otherTab = await context.newPage()
  await signIn(otherTab, 'member6')
  await refocus(page, 'member')
  await expect(page.getByRole('heading', { name: 'Neha Iyer' })).toBeVisible()
  await expect(page.getByRole('article', { name: 'Summit Loop' })).toContainText('Expired')
  await expect(page.getByRole('article', { name: 'Lime Yard' })).toHaveCount(0)
  await button(otherTab, 'Sign out').click()
  await expect(otherTab).toHaveURL('/')
  await refocus(page, 'member')
  await expect(page).toHaveURL('/login')
  await expect(page.getByText('Neha Iyer')).toHaveCount(0)
  await expect(page.getByRole('article')).toHaveCount(0)
})

test('a delayed identity response cannot replace a newer account check', async ({ page, context }) => {
  await signIn(page, 'member4')
  await expect(page.getByRole('heading', { name: 'Rohan Mehta' })).toBeVisible()
  const other = await context.newPage()
  const endpoint = '**/api/v1/auth/workspaces/member'
  let release!: () => void
  const gate = new Promise<void>(resolve => { release = resolve })
  let captured!: () => void
  const ready = new Promise<void>(resolve => { captured = resolve })
  await page.route(endpoint, async route => {
    const response = await route.fetch()
    captured()
    await gate
    // Reorder only the old read. Do not restore a previous session cookie.
    const headers = response.headers()
    delete headers['set-cookie']
    await route.fulfill({ response, headers })
  }, { times: 1 })
  const first = page.waitForRequest(endpoint)
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  const request = await first
  try {
    await ready
    await signIn(other, 'member6')
    await expect(page.getByRole('heading', { name: 'Neha Iyer' })).toBeVisible()
    await refocus(page, 'member')
    await expect(page.getByRole('heading', { name: 'Neha Iyer' })).toBeVisible()
  } finally {
    release()
  }
  const response = await request.response()
  if (response) await response.finished()
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
  await expect(page.getByRole('heading', { name: 'Rohan Mehta' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Neha Iyer' })).toBeVisible()
})
