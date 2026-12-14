import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

const { accounts } = JSON.parse(readFileSync('docs/demo/roster.json', 'utf8')) as {
  accounts: { id: string, role: string }[]
}

test('desktop navigation, keyboard control and saved theme', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await expect(page.getByRole('status')).toHaveText('System online')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: 'test-results/desktop.png', fullPage: true })
  await page.getByRole('button', { name: 'Switch to light mode' }).focus()
  await page.keyboard.press('Enter')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect(page.getByRole('status')).toHaveText('System online')
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: 'test-results/light.png', fullPage: true })
  await page.getByRole('navigation', { name: 'Explore' }).getByRole('link', { name: 'Who it’s for' }).press('Enter')
  await expect(page).toHaveURL('/#audiences')
  await expect(page.locator('#audiences')).toBeFocused()
  await page.getByRole('link', { name: 'Member sign in', exact: true }).press('Enter')
  await expect(page.getByRole('heading', { name: 'Member sign in' })).toBeVisible()
  await page.getByRole('link', { name: 'All workspaces' }).click()
  await expect(page).toHaveURL('/')
})

test('all mobile sign-in links match the synthetic roster and support refresh', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/')
  await expect(page.getByRole('status')).toHaveText('System online')
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: 'test-results/mobile.png', fullPage: true })
  for (const id of ['member', 'trainer', 'owner', 'admin']) {
    if (id === 'admin') await page.goto('/workspaces/admin')
    else await page.locator('a[href="/workspaces/' + id + '"]').click()
    await page.reload()
    const emails = accounts.filter(account => account.role === id).map(account => account.id + '@easyfit.test')
    await expect(page.locator('li strong')).toHaveText(emails)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
    await page.getByRole('link', { name: 'All workspaces' }).click()
  }
})

test('database and API failures show a retry action and recover', async ({ page }) => {
  await page.route('**/health/ready', route => route.fulfill({ status: 503 }))
  await page.goto('/')
  await expect(page.getByRole('status')).toHaveText('Database offline')
  await page.route('**/health/live', route => route.abort())
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByRole('status')).toHaveText('API offline')
  await page.unrouteAll()
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByRole('status')).toHaveText('System online')
})
