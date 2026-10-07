import { expect, test } from '@playwright/test'

const apiUrl = 'http://localhost:3000'
const username = 'tc07.student'
const password = 'Tc07TestPass!'
const literatureTitle = 'TC-07: testboek voor leesstatus'

test('wisselt de leesstatus en bewaart die na opnieuw laden @serial-db', async ({
  page,
  request,
}) => {
  const loginResponse = await request.post(`${apiUrl}/auth/login`, {
    data: { username, password },
  })

  expect(loginResponse.status()).toBe(200)
  const { access_token: accessToken } = (await loginResponse.json()) as {
    access_token: string
  }
  expect(accessToken).toBeTruthy()

  await page.addInitScript((token: string) => {
    sessionStorage.setItem('access_token', token)
  }, accessToken)

  const literatureItem = page.locator('.literature-item').filter({
    has: page.getByRole('heading', { name: literatureTitle, exact: true }),
  })
  const readCheckbox = literatureItem.getByRole('checkbox', { name: 'Gelezen' })

  await page.goto('/reading-list')
  await expect(page.getByRole('heading', { name: 'Mijn leeslijst' })).toBeVisible()
  await expect(literatureItem).toHaveCount(1)
  await expect(readCheckbox).not.toBeChecked()

  await readCheckbox.check()
  await expect(readCheckbox).toBeChecked()

  await page.reload()
  await expect(readCheckbox).toBeChecked()

  await readCheckbox.uncheck()
  await expect(readCheckbox).not.toBeChecked()

  await page.reload()
  await expect(readCheckbox).not.toBeChecked()
})
