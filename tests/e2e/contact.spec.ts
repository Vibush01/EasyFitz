import { expect, test } from '@playwright/test'
import { button } from './steps.js'

test('public guides have focused navigation, relevant signup and a shared contact form', async ({ page }) => {
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Account' })
  await expect(nav.getByRole('link')).toHaveText(['Get started', 'Sign in'])
  await expect(nav.getByRole('button')).toHaveCount(1)
  await expect(page.getByRole('banner').locator('a[href="/gyms"]')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Browse gyms' })).toHaveCount(1)
  await button(page, 'Trainer').click()
  await expect(page.getByText('Shortlisted')).toBeVisible()
  for (const [path, role] of [['members', 'member'], ['trainers', 'trainer'], ['gym-owners', 'owner']]) {
    await page.locator('#audiences a[href="/for/' + path + '"]').click()
    await page.reload()
    await expect(page).toHaveTitle(/guide · EasyFitTrack/)
    await expect(nav.getByRole('link', { name: 'Get started' })).toHaveAttribute('href', '/register?start=' + role)
    await expect(page.locator('a[href*="admin"]')).toHaveCount(0)
    await expect(page.getByRole('form', { name: 'Contact us' })).toBeVisible()
    await page.getByRole('link', { name: 'All roles' }).click()
    await expect(page.locator('#audiences')).toBeFocused()
  }
})

test('public pages fit narrow and wide screens in both themes', async ({ page }) => {
  for (const path of ['/', '/for/members', '/for/trainers', '/for/gym-owners']) {
    await page.goto(path)
    await page.evaluate(() => document.fonts.ready)
    for (const theme of ['light', 'dark']) {
      await button(page, 'Switch to ' + theme + ' mode').click()
      for (const width of [320, 393, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 860 })
        expect(await page.evaluate(() => document.documentElement.scrollWidth), path + ' ' + width).toBeLessThanOrEqual(width)
      }
    }
    if (path === '/') {
      await page.setViewportSize({ width: 393, height: 860 })
      await button(page, 'Switch to light mode').click()
      const form = page.getByRole('form', { name: 'Contact us' })
      const category = form.getByRole('combobox', { name: 'Category' })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await category.press('Space')
      await expect(page.locator('.contact-category:open')).toBeVisible()
      await expect(category).toHaveCSS('appearance', 'base-select')
      await page.screenshot({ path: 'test-results/contact-picker.png', animations: 'disabled' })
      await page.keyboard.press('Escape')
      await expect(category).toBeFocused()
      await expect(category).toHaveValue('')
      await page.emulateMedia({ reducedMotion: null })
      await button(page, 'Switch to dark mode').click()
    }
    if (path === '/for/members') {
      await page.locator('.role-hero').screenshot({ path: 'test-results/guide.png' })
    }
  }
})
