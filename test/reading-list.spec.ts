import { expect, test } from '@playwright/test'
import { jwtDecode } from 'jwt-decode'
import type { Literature, ReadingList } from '../src/api/generated/bookie.ts'

const apiUrl = 'http://localhost:3000'
const username = 'tc06.student'
const password = 'Tc06TestPass!'
const catalogLiteratureId = '000000000000000000000061'
const catalogTitle = 'TC-06: catalogustitel'

test('voegt catalogus- en adviestitels toe en voorkomt dubbele leeslijstitems @serial-db', async ({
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
  const { studentId } = jwtDecode<{ studentId: string }>(accessToken)
  expect(studentId).toBeTruthy()
  const headers = { Authorization: `Bearer ${accessToken}` }
  const cleanupLiteratureIds = new Set([catalogLiteratureId])

  try {
    await page.addInitScript((token) => {
      sessionStorage.setItem('access_token', token)
    }, accessToken)

    const literatureCard = (title: string) =>
      page.locator('.literature-item').filter({
        has: page.getByRole('heading', { name: title, exact: true }),
      })

    // In CI draait geen recommender: het advies krijgt een vast antwoord.
    // Het boek is de TC-07-fixture, die echt in de testdatabase staat.
    await page.route(`${apiUrl}/advies`, (route) =>
      route.fulfill({
        json: {
          items: [
            {
              literature: {
                _id: '000000000000000000000007',
                title: 'TC-07: testboek voor leesstatus',
                author: 'TC-07 Testauteur',
                type: 'Book',
                description: 'Vaste fixture voor de leesstatus E2E-test.',
                level: '2F',
              },
              reason: 'Vast testadvies',
            },
          ],
        },
      }),
    )

    await page.goto('/literature')
    await expect(page.getByRole('heading', { name: 'Literatuur' })).toBeVisible()
    await page.getByLabel('Zoek in de collectie').fill(catalogTitle)
    await expect(literatureCard(catalogTitle)).toBeVisible()
    await literatureCard(catalogTitle).getByRole('button', { name: 'Zet op leeslijst' }).click()
    await expect(
      literatureCard(catalogTitle).getByRole('button', {
        name: 'Toegevoegd aan leeslijst',
      }),
    ).toBeVisible()

    await page.getByRole('button', { name: 'Gebruikersmenu' }).click()
    await page.getByRole('menuitem', { name: 'Mijn leesadvies' }).click()
    await expect(page.getByRole('heading', { name: 'Mijn leesadvies' })).toBeVisible()
    const adviceItems = page.locator('.advice-list .literature-item')
    await expect(adviceItems.first()).toBeVisible()
    const adviceTitles = await adviceItems.locator('h2').allTextContents()
    const adviceTitle = adviceTitles.find((title) => title !== catalogTitle)
    expect(
      adviceTitle,
      'Leesadvies moet een titel naast de catalogusfixture bevatten',
    ).toBeDefined()

    const literatureResponse = await request.get(`${apiUrl}/boek`, { headers })
    expect(literatureResponse.status()).toBe(200)
    const adviceLiterature = ((await literatureResponse.json()) as Literature[]).find(
      (literature) => literature.title === adviceTitle,
    )
    expect(adviceLiterature, `Adviesboek "${adviceTitle}" moet in de catalogus staan`).toBeDefined()

    cleanupLiteratureIds.add(adviceLiterature!._id)

    await literatureCard(adviceTitle!).getByRole('button', { name: 'Zet op leeslijst' }).click()
    await expect(
      literatureCard(adviceTitle!).getByRole('button', {
        name: 'Toegevoegd aan leeslijst',
      }),
    ).toBeVisible()

    await page.getByRole('button', { name: 'Gebruikersmenu' }).click()
    await page.getByRole('menuitem', { name: 'Mijn leeslijst' }).click()
    await expect(page.getByRole('heading', { name: 'Mijn leeslijst' })).toBeVisible()
    await expect(page.getByText('2 items', { exact: true })).toBeVisible()
    await expect(literatureCard(catalogTitle)).toHaveCount(1)
    await expect(literatureCard(adviceTitle!)).toHaveCount(1)

    const readingListResponse = await request.get(`${apiUrl}/readinglist/${studentId}`, {
      headers,
    })
    expect(readingListResponse.status()).toBe(200)
    const savedReadingList = (await readingListResponse.json()) as ReadingList
    expect(savedReadingList.items.map((item) => item.literatureId.title).sort()).toEqual(
      [catalogTitle, adviceTitle].sort(),
    )

    const duplicateResponse = await request.post(`${apiUrl}/readinglist/${studentId}/items`, {
      headers,
      data: { literatureId: catalogLiteratureId },
    })
    expect(duplicateResponse.status()).toBe(409)
    expect((await duplicateResponse.json()).message).toBe(
      'Literature is already in the reading list',
    )

    const listAfterDuplicate = await request.get(`${apiUrl}/readinglist/${studentId}`, {
      headers,
    })
    expect(listAfterDuplicate.status()).toBe(200)
    expect(((await listAfterDuplicate.json()) as ReadingList).items).toHaveLength(2)

    await page
      .getByRole('navigation', { name: 'Hoofdnavigatie' })
      .getByRole('link', {
        name: 'Catalogus',
      })
      .click()
    await expect(page.getByRole('heading', { name: 'Literatuur' })).toBeVisible()
    await page.getByLabel('Zoek in de collectie').fill(catalogTitle)
    await expect(
      literatureCard(catalogTitle).getByRole('button', {
        name: 'Staat al op de leeslijst',
      }),
    ).toBeVisible()
  } finally {
    for (const literatureId of cleanupLiteratureIds) {
      const response = await request.delete(`${apiUrl}/readinglist/${studentId}/items`, {
        headers,
        data: { literatureId },
      })
      expect([200, 404]).toContain(response.status())
    }

    const remainingList = await request.get(`${apiUrl}/readinglist/${studentId}`, {
      headers,
    })
    expect(remainingList.status()).toBe(200)
    const remainingIds = ((await remainingList.json()) as ReadingList).items.map(
      (item) => item.literatureId._id,
    )
    for (const literatureId of cleanupLiteratureIds) {
      expect(remainingIds).not.toContain(literatureId)
    }
  }
})
