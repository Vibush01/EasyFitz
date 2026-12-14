import { expect, test } from '@playwright/test'
import { openWorkspaceMenu, testAccounts } from './steps.js'
import { randomBytes } from 'node:crypto'

test('all 15 isolated demo accounts sign in through the form and sign out', async ({ page }) => {
  test.setTimeout(90_000)
  const accounts = testAccounts()
  expect(accounts.length).toBe(15)
  await page.goto('/')
  for (const { role, name, email, password } of accounts) {
    if (role === 'admin') await page.goto('/workspaces/admin')
    else await page.locator('a[href="/workspaces/' + role + '"]').click()
    await page.getByRole('button', { name: email, exact: true }).click()
    await expect(page.getByLabel('Email')).toHaveValue(email)
    if (email === 'member1@easyfit.test') {
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: 'test-results/signin.png', fullPage: true })
    }
    await page.getByLabel('Password', { exact: true }).fill(password)
    await page.locator('form').getByRole('button', { name: 'Sign in' }).click()
    if (role === 'owner') {
      await expect(page).toHaveURL(/\/account\/owner\?gym=[a-f0-9]{24}$/)
    } else {
      await expect(page).toHaveURL('/account/' + role)
    }
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
    if (role === 'admin') await expect(page.getByRole('link', { name: 'Member' })).toHaveCount(0)
    if (email === 'trainer1@easyfit.test') {
      await page.getByRole('link', { name: 'Member', exact: true }).click()
      await page.reload()
      await expect(page.getByRole('heading', { name: 'Member workspace' })).toBeVisible()
      await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
    }
    await page.getByRole('button', { name: 'Sign out' }).click()
    await expect(page).toHaveURL('/')
  }
  await page.goto('/account/admin')
  await expect(page).toHaveURL('/login')
})

test('register a fictional member on mobile and reject direct admin access', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/login')
  await page.getByRole('link', { name: 'Create account' }).click()
  const password = randomBytes(16).toString('hex')
  const email = 'sample' + Date.now() + '@example.test'
  await page.getByLabel('Display name').fill('Demo User')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByText(/Account created/)).toBeVisible()
  await expect(page.getByLabel('Email')).toHaveValue(email)
  const signIn = page.locator('form').getByRole('button', { name: 'Sign in' })
  await page.getByLabel('Password', { exact: true }).fill('incorrect')
  await signIn.click()
  await expect(page.getByRole('alert')).toHaveText('Email or password is incorrect.')
  await page.getByLabel('Password', { exact: true }).fill(password)
  await signIn.click()
  await expect(page.getByRole('heading', { name: 'Demo User' })).toBeVisible()
  await page.getByRole('button', { name: 'Switch to light mode' }).click()
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: 'test-results/account.png', fullPage: true })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  await page.goto('/account/admin')
  await expect(page.getByRole('alert')).toContainText('unavailable for your account')
  await expect(page.getByRole('heading', { name: 'Admin workspace' })).toHaveCount(0)
  await page.goto('/')
  await page.getByRole('link', { name: 'Account', exact: true }).click()
  await openWorkspaceMenu(page)
  const logout = page.waitForResponse(response => response.url().endsWith('/auth/logout'))
  await page.getByRole('button', { name: 'Sign out' }).click()
  expect((await logout).status()).toBe(204)
  await expect(page).toHaveURL('/')
  await page.goto('/account/member')
  await expect(page).toHaveURL('/login')
})

test('external mode directs demo users to the demo launcher without prefilling a login', async ({ page }) => {
  await page.route('**/health/ready', route => route.fulfill({
    json: { status: 'ready' }, headers: { 'X-Demo-Accounts': 'false' },
  }))
  await page.goto('/workspaces/member')
  await expect(page.getByText('External', { exact: true })).toBeVisible()
  await expect(page.getByText(/Demo accounts are unavailable/)).toContainText('npm run dev:demo')
  await expect(page.locator('.roster')).toHaveCount(0)
  await expect(page.getByLabel('Email')).toHaveValue('')
  await expect(page.getByLabel('Password', { exact: true })).toBeEditable()
})
