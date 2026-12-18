import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

export function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true })
}

export async function register(page: Page, role: 'member' | 'trainer' | 'owner' = 'member', name = 'Riya Patel') {
  const email = randomBytes(8).toString('hex') + '@example.test'
  const password = randomBytes(16).toString('hex')
  await page.goto('/register')
  if (role === 'owner') await button(page, 'Run a gym').click()
  if (role === 'trainer') await button(page, 'Coach').click()
  await page.getByLabel('Display name').fill(name)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await button(page, 'Create account').click()
  await expect(page.getByText(/Account created/)).toBeVisible()
  await page.getByLabel('Password', { exact: true }).fill(password)
  await button(page, 'Sign in').click()
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
}

export async function coachProfile(page: Page) {
  await page.getByLabel('Coaching summary').fill('I help new runners build endurance with group training.')
  await page.getByLabel('Years of coaching experience').fill('0')
  await button(page, 'Cardio').click()
  await page.getByLabel('Interested in finding work at a gym').check()
  await button(page, 'Save trainer profile').click()
  await expect(page.getByText('Unverified', { exact: true })).toBeVisible()
}

export function testAccounts() {
  const directory = test.info().project.name === 'chat' ? 'private/browser-tests/chat/' : 'private/browser-tests/'
  return readFileSync(directory + 'demo-logins.csv', 'utf8').trim().split(/\r?\n/).slice(1).map(line => {
    const [role, name, email, password, extra] = line.split(',')
    if (!role || !name || !email || !password || extra !== undefined) throw new Error('Invalid test account row')
    return { role, name, email, password }
  })
}

export async function signIn(page: Page, id: string) {
  const email = id + '@easyfit.test'
  const row = testAccounts().find(account => account.email === email)
  if (!row) throw new Error('Missing test fixture')
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(row.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('heading', { name: row.name, exact: true })).toBeVisible()
}

export async function openWorkspaceMenu(page: Page) {
  await expect(page.locator('.dashboard-heading h1')).toBeVisible()
  const menu = button(page, 'Menu')
  if (await menu.isVisible() && !(await page.getByRole('dialog').isVisible())) await menu.click()
}

export async function openWorkspaceLink(page: Page, name: string, keyboard = false) {
  await openWorkspaceMenu(page)
  const link = page.getByRole('navigation', { name: 'Workspace navigation' }).getByRole('link', { name, exact: true })
  if (keyboard) await link.press('Enter')
  else await link.click()
}
