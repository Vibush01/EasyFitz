import { expect, test } from '@playwright/test'
import { button } from './steps.js'

test('public landing offers three signup paths and keeps reviewer entry private', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#audiences article')).toHaveCount(3)
  await expect(page.locator('a[href*="/admin"]')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: /^Your fitness/ })).toBeVisible()
  for (const [role, action] of [
    ['member', 'Train'], ['trainer', 'Coach'], ['owner', 'Run a gym'],
  ] as const) {
    await page.locator('a[href="/register?start=' + role + '"]').click()
    await expect(button(page, action)).toHaveAttribute('aria-pressed', 'true')
    await page.goBack()
  }
  const question = page.locator('.faq-list summary').filter({ hasText: 'Can I use EasyFitTrack without joining a gym?' })
  await question.press('Enter')
  const faq = page.getByRole('region', { name: 'Common questions' })
  await expect(faq.getByText(/^Yes. Choose home training/)).toBeVisible()
  await faq.screenshot({ path: 'test-results/faq.png', animations: 'disabled' })
  await question.press('Space')
  await expect(faq.getByText(/^Yes. Choose home training/)).toBeHidden()
  await expect(question).toBeFocused()
  await page.goto('/workspaces/admin')
  await expect(page.getByRole('heading', { name: 'Admin sign in' })).toBeVisible()
})
