import { expect, test, type Page } from '@playwright/test'
import { button, openWorkspaceLink, openWorkspaceMenu, signIn } from './steps.js'

test.use({ viewport: { width: 320, height: 700 }, reducedMotion: 'reduce' })

// These samples use opaque sRGB text, backgrounds and borders.
function contrast(a: string, b: string) {
  function luminance(color: string) {
    const rgb = color.match(/^rgb\((\d+), (\d+), (\d+)\)$/)
    if (!rgb) throw new Error('Expected opaque RGB, received ' + color)
    return rgb.slice(1).reduce((sum, value, index) => {
      const n = Number(value) / 255
      const linear = n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
      return sum + linear * [0.2126, 0.7152, 0.0722][index]!
    }, 0)
  }
  const x = luminance(a)
  const y = luminance(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

async function checkPage(page: Page) {
  await page.evaluate(() => document.fonts.ready)
  await expect(page.getByRole('main')).toHaveCount(1)
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
  for (const control of await page.locator('input:visible, select:visible, button:visible, textarea:visible, a:visible').all()) {
    await expect(control).toHaveAccessibleName(/\S/)
  }
  const fields = await page.locator('input:visible:not([type=checkbox]), textarea:visible, select:visible').evaluateAll(
    nodes => nodes.map(node => {
      const style = getComputedStyle(node)
      return { field: style.backgroundColor, border: style.borderColor, text: style.color }
    }),
  )
  for (const { field, border, text } of fields) {
    expect(contrast(field, border)).toBeGreaterThanOrEqual(3)
    expect(contrast(field, text)).toBeGreaterThanOrEqual(4.5)
  }
}

test('keyboard registration controls have visible focus and readable fields in both themes', async ({ page }) => {
  await page.goto('/')
  await page.goto('/register')
  await expect(page).toHaveTitle(/Create account/)
  for (const theme of ['dark', 'light']) {
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
    await checkPage(page)
    await button(page, 'Coach').press('Space')
    await expect(button(page, 'Coach')).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press('Tab')
    await expect(button(page, 'Run a gym')).toBeFocused()
    await page.keyboard.press('Tab')
    const input = page.getByLabel('Display name')
    await expect(input).toBeFocused()
    const colors = await input.evaluate(el => {
      const style = getComputedStyle(el)
      return {
        border: style.borderColor, focus: style.outlineColor, field: style.backgroundColor,
        surface: getComputedStyle(el.closest('form')!).backgroundColor,
        placeholder: getComputedStyle(el, '::placeholder').color,
      }
    })
    await expect(input).toHaveCSS('outline-style', 'solid')
    expect(contrast(colors.field, colors.placeholder)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(colors.border, colors.surface)).toBeGreaterThanOrEqual(3)
    expect(contrast(colors.focus, colors.surface)).toBeGreaterThanOrEqual(3)
    if (theme === 'dark') await button(page, 'Switch to light mode').press('Enter')
  }
  await page.setViewportSize({ width: 1280, height: 850 })
  await checkPage(page)
  await page.screenshot({ path: 'test-results/review-keyboard.png', fullPage: true })
})

test('member can skip navigation, reach logging by keyboard and sign out in another window', async ({ page, context }) => {
  const nutrition = '**/api/v1/me/nutrition?date=*'
  await page.route(nutrition, route => route.fulfill({ status: 503, json: { error: { message: 'Summary unavailable' } } }))
  await signIn(page, 'member1')
  const summary = page.getByRole('region', { name: 'Nutrition today' })
  await expect(summary.getByRole('alert')).toContainText('Summary unavailable')
  await expect(page.getByRole('heading', { name: 'Stay consistent' })).toBeVisible()
  await page.unroute(nutrition)
  await summary.getByRole('button', { name: 'Refresh' }).click()
  await expect(summary).toContainText('kcal')
  const create = page.getByRole('button', { name: /^Create trainer profile/ })
  await expect(create).toBeVisible()
  await checkPage(page)
  expect(await create.evaluate(el => {
    const icon = el.querySelector('.symbol')!.getBoundingClientRect()
    const button = el.getBoundingClientRect()
    return icon.top >= button.top && icon.bottom <= button.bottom && icon.left >= button.left && icon.right <= button.right
  })).toBe(true)
  await page.setViewportSize({ width: 375, height: 812 })
  const menu = button(page, 'Menu')
  const drawer = page.getByRole('dialog')
  await menu.press('Enter')
  await expect(drawer).toBeVisible()
  await expect(drawer).toHaveCSS('animation-name', 'none')
  await page.screenshot({ path: 'test-results/member-drawer.png', animations: 'disabled' })
  await expect(button(page, 'Close menu')).toBeFocused()
  await expect(menu).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Shift+Tab')
  expect(await page.evaluate(() => !!document.activeElement?.closest('dialog'))).toBe(true)
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
  await expect(menu).toBeFocused()
  await menu.click()
  await page.mouse.click(370, 400)
  await expect(drawer).toBeHidden()
  await menu.click()
  await drawer.getByRole('link', { name: 'My nutrition' }).press('Enter')
  await expect(drawer).toBeHidden()
  await expect(page.getByRole('region', { name: 'My nutrition' })).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  await menu.click()
  await page.setViewportSize({ width: 1024, height: 812 })
  await expect(drawer).toBeHidden()
  await expect(page.getByRole('complementary').getByRole('link', { name: 'My nutrition' })).toBeVisible()
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/account/member?tab=profile')
  await expect(create).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(button(page, 'Skip to Profile')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('region', { name: 'Profile' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(button(page, 'Edit fitness profile')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(create).toBeFocused()
  await create.screenshot({ path: 'test-results/review-mobile.png' })
  await openWorkspaceLink(page, 'My workouts', true)
  await button(page, '+ Log workout').press('Enter')
  await expect(page.getByLabel('Exercise library')).toBeFocused()
  await expect(page.getByRole('button', { name: /^Add / }).first()).toBeVisible()
  await checkPage(page)
  await button(page, 'Cancel').press('Enter')
  await openWorkspaceLink(page, 'My nutrition', true)
  await expect(page.getByRole('region', { name: 'My nutrition' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByLabel('Log date (IST)')).toBeFocused()
  await checkPage(page)
  await button(page, '+ Add food').press('Enter')
  await expect(page.getByLabel('Search foods')).toBeFocused()
  await button(page, 'Cancel').press('Enter')
  await openWorkspaceLink(page, 'Weight history', true)
  await expect(page).toHaveTitle(/Weight history/)
  await page.keyboard.press('Tab')
  await expect(button(page, '+ Log weight')).toBeFocused()
  await page.keyboard.press('Enter')
  const field = page.getByLabel('Weight (kg)')
  await expect(field).toBeFocused()
  await checkPage(page)
  const other = await context.newPage()
  await other.goto('/account/member')
  await expect(button(other, 'Menu')).toBeVisible()
  // Hold the identity check so old health fields must disappear before the API replies.
  let resume!: () => void
  const gate = new Promise<void>(resolve => { resume = resolve })
  await page.route('**/auth/workspaces/member', async route => { await gate; await route.continue() })
  try {
    await openWorkspaceMenu(other)
    await button(other, 'Sign out').click()
    await expect(other).toHaveURL('/')
    await expect(field).toHaveCount(0)
    await expect(page.getByText('Checking access…')).toBeVisible()
  } finally {
    resume()
  }
  await expect(page).toHaveURL('/login')
})

test('reviewer resolves a retried contact message, reviews a gym by keyboard and loses access on expiry', async ({ page, context }) => {
  await test.step('Retry a public submission, resolve it once and verify the archive', async () => {
    await page.setViewportSize({ width: 375, height: 810 })
    await page.goto('/for/trainers')
    await page.getByRole('link', { name: 'Contact us' }).click()
    const form = page.getByRole('form', { name: 'Contact us' })
    await form.getByLabel('Name').fill('Demo Visitor')
    await form.getByLabel('Email').fill('demo@example.org')
    await form.getByLabel('Category').selectOption('Trainer jobs')
    await form.getByLabel('Subject').fill('Application status')
    const message = 'Where do I find my submitted applications?'
    await form.getByLabel('Message').fill(message)
    await button(page, 'Send message').click()
    await expect(form.getByRole('alert')).toContainText('.test')
    await form.getByLabel('Email').fill('demo@example.test')
    await page.route('**/api/v1/contact', async route => {
      await route.fetch()
      await route.abort()
    }, { times: 1 })
    await button(page, 'Send message').click()
    await expect(form.getByRole('alert')).toContainText('Connection unavailable')
    await expect(form.getByLabel('Message')).toHaveValue(message)
    await button(page, 'Send message').click()
    await expect(form.getByRole('status')).toContainText('Message received')
    await expect(form.getByLabel('Message')).toHaveValue('')
    await signIn(page, 'admin1')
    await openWorkspaceLink(page, 'Contact inbox')
    await page.getByLabel('Category').selectOption('Feedback')
    await expect(page.getByText('No open messages for this selection.')).toBeVisible()
    await page.getByLabel('Category').selectOption('Trainer jobs')
    await page.getByText('Application status', { exact: true }).click()
    await expect(page.getByText(message)).toBeVisible()
    await expect(page.getByText('demo@example.test · From Trainer page')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
    await page.screenshot({ path: 'test-results/inbox.png', fullPage: true })
    await button(page, 'Mark resolved').click()
    await expect(page.getByText('No open messages for this selection.')).toBeVisible()
    await page.reload()
    await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption('resolved')
    await page.getByText('Application status', { exact: true }).click()
    await expect(page.getByText(message)).toBeVisible()
    await expect(button(page, 'Mark resolved')).toHaveCount(0)
  })
  await page.setViewportSize({ width: 320, height: 700 })
  await openWorkspaceLink(page, 'Review queue', true)
  await button(page, 'Switch to light mode').press('Enter')
  for (const name of [/^Approved/, /^Rejected/, /^Pending/]) {
    const filter = page.getByRole('button', { name })
    await filter.click()
    await expect(filter).toHaveAttribute('aria-pressed', 'true')
  }
  await page.getByRole('button', { name: /Cedar Steps/ }).press('Enter')
  await expect(button(page, 'Review queue')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(button(page, 'Reject')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Reason for rejection')).toBeFocused()
  await checkPage(page)
  await context.clearCookies()
  await button(page, 'Refresh reviews').click()
  await expect(page).toHaveURL('/login')
  await expect(page.getByText(/Cedar Steps/)).toHaveCount(0)
})
