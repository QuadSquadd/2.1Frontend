import { expect, test } from '@playwright/test'

const mockStudent = {
  id: '00000000-0000-4000-8000-000000000001',
  username: 'student@example.test',
  password: 'test-password',
  accessToken:
    'e30.eyJyb2xlIjoiU1RVREVOVCIsInN0dWRlbnRJZCI6IjAwMDAwMDAwLTAwMDAtNDAwMC04MDAwLTAwMDAwMDAwMDAwMSJ9.test-signature',
} as const

test('bewaart onopgeslagen leesprofielgegevens na navigeren', async ({ page }) => {
  await page.addInitScript((accessToken) => {
    sessionStorage.setItem('access_token', accessToken)
    sessionStorage.removeItem('reading_profile_draft')
  }, mockStudent.accessToken)

  await page.route('http://localhost:3000/**', async (route) => {
    const { pathname } = new URL(route.request().url())

    if (pathname.startsWith('/profiel/')) {
      await route.fulfill({
        status: 404,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Reading profile not found' }),
      })
      return
    }

    if (pathname === '/boek') {
      await route.fulfill({ status: 200, json: [] })
      return
    }

    if (pathname.startsWith('/readinglist/')) {
      await route.fulfill({ status: 200, json: { items: [] } })
      return
    }

    await route.fulfill({ status: 404, json: { message: 'Unexpected test request' } })
  })

  await page.goto('/reading-profile')
  await expect(page.getByRole('heading', { name: 'Mijn leesprofiel' })).toBeVisible()

  await page.getByRole('radio', { name: '2F', exact: true }).check()
  await page.getByRole('checkbox', { name: 'Fantasy', exact: true }).check()
  await page.getByRole('checkbox', { name: 'detective', exact: true }).check()
  await page.getByRole('radio', { name: 'Kort', exact: true }).check()
  await page.getByLabel('Mijn leesdoel').fill('Een boek per maand uitlezen')
  await page.getByRole('radio', { name: 'Spanning', exact: true }).check()
  await page.getByRole('radio', { name: 'Fictie', exact: true }).check()
  await page.getByRole('radio', { name: 'Alleen tekst', exact: true }).check()

  await expect(page.getByRole('button', { name: 'Leesprofiel opslaan' })).toBeEnabled()

  await page.getByRole('link', { name: 'Catalogus' }).click()
  await expect(page).toHaveURL(/\/literature$/)

  await page.getByRole('button', { name: 'Gebruikersmenu' }).click()
  await page.getByRole('menuitem', { name: 'Mijn leesprofiel' }).click()
  await expect(page.getByRole('heading', { name: 'Mijn leesprofiel' })).toBeVisible()

  await expect(page.getByRole('radio', { name: '2F', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Fantasy', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'detective', exact: true })).toBeChecked()
  await expect(page.getByRole('radio', { name: 'Kort', exact: true })).toBeChecked()
  await expect(page.getByLabel('Mijn leesdoel')).toHaveValue('Een boek per maand uitlezen')
  await expect(page.getByRole('radio', { name: 'Spanning', exact: true })).toBeChecked()
  await expect(page.getByRole('radio', { name: 'Fictie', exact: true })).toBeChecked()
  await expect(page.getByRole('radio', { name: 'Alleen tekst', exact: true })).toBeChecked()
})

test('annuleert wijzigingen, wist het concept en keert terug naar de catalogus', async ({
  page,
}) => {
  await page.addInitScript((accessToken) => {
    sessionStorage.setItem('access_token', accessToken)
    sessionStorage.removeItem('reading_profile_draft')
  }, mockStudent.accessToken)

  await page.route('http://localhost:3000/**', async (route) => {
    const { pathname } = new URL(route.request().url())

    if (pathname.startsWith('/profiel/')) {
      await route.fulfill({
        status: 404,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Reading profile not found' }),
      })
      return
    }

    if (pathname === '/boek') {
      await route.fulfill({ status: 200, json: [] })
      return
    }

    if (pathname.startsWith('/readinglist/')) {
      await route.fulfill({ status: 200, json: { items: [] } })
      return
    }

    await route.fulfill({ status: 404, json: { message: 'Unexpected test request' } })
  })

  await page.goto('/reading-profile')
  await expect(page.getByRole('heading', { name: 'Mijn leesprofiel' })).toBeVisible()
  await page.getByRole('radio', { name: '2F', exact: true }).check()
  await expect(page.evaluate(() => sessionStorage.getItem('reading_profile_draft'))).resolves.toContain(
    '"readingLevel":"2F"',
  )

  await page.getByRole('button', { name: 'Wijzigingen annuleren' }).click()
  await expect(page).toHaveURL(/\/literature$/)
  await expect(page.evaluate(() => sessionStorage.getItem('reading_profile_draft'))).resolves.toBeNull()
})

test('slaat een geldig leesprofiel op en toont een bevestiging', async ({
  page,
}) => {
  let savedProfile: unknown

  await page.addInitScript((accessToken) => {
    sessionStorage.setItem('access_token', accessToken)
    sessionStorage.removeItem('reading_profile_draft')
  }, mockStudent.accessToken)

  await page.route('http://localhost:3000/**', async (route) => {
    const { pathname } = new URL(route.request().url())
    const method = route.request().method()

    if (pathname === '/profiel' && method === 'POST') {
      savedProfile = route.request().postDataJSON()
      await route.fulfill({ status: 201, json: {} })
      return
    }

    if (pathname.startsWith('/profiel/')) {
      await route.fulfill({
        status: 404,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Reading profile not found' }),
      })
      return
    }

    if (pathname === '/boek') {
      await route.fulfill({ status: 200, json: [] })
      return
    }

    if (pathname.startsWith('/readinglist/')) {
      await route.fulfill({ status: 200, json: { items: [] } })
      return
    }

    await route.fulfill({ status: 404, json: { message: 'Unexpected test request' } })
  })

  await page.goto('/reading-profile')
  await expect(page.getByRole('heading', { name: 'Mijn leesprofiel' })).toBeVisible()

  await page.getByRole('radio', { name: '2F', exact: true }).check()
  await page.getByRole('checkbox', { name: 'Fantasy', exact: true }).check()
  await page.getByRole('checkbox', { name: 'detective', exact: true }).check()
  await page.getByRole('radio', { name: 'Kort', exact: true }).check()
  await page.getByLabel('Mijn leesdoel').fill('Een boek per maand uitlezen')
  await page.getByRole('radio', { name: 'Spanning', exact: true }).check()
  await page.getByRole('radio', { name: 'Fictie', exact: true }).check()
  await page.getByRole('radio', { name: 'Alleen tekst', exact: true }).check()

  await page.getByRole('button', { name: 'Leesprofiel opslaan' }).click()

  await expect(page.getByRole('status')).toHaveText('Je leesprofiel is opgeslagen.')
  await expect(page.getByRole('button', { name: 'Wijzigingen opslaan' })).toBeVisible()
  await expect(page.getByRole('radio', { name: '2F', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Fantasy', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'detective', exact: true })).toBeChecked()
  await expect(page.getByRole('radio', { name: 'Kort', exact: true })).toBeChecked()
  await expect(page.getByLabel('Mijn leesdoel')).toHaveValue('Een boek per maand uitlezen')
  await expect(page.getByRole('radio', { name: 'Spanning', exact: true })).toBeChecked()
  await expect(page.getByRole('radio', { name: 'Fictie', exact: true })).toBeChecked()
  await expect(page.getByRole('radio', { name: 'Alleen tekst', exact: true })).toBeChecked()

  expect(savedProfile).toEqual({
    readingLevel: '2F',
    genres: ['Fantasy'],
    themes: ['detective'],
    desiredLength: 'short',
    readingGoal: 'Een boek per maand uitlezen',
    answers: {
      leeservaring: 'spanning',
      waargebeurdOfFictie: 'fictie',
      tekstOfAfbeeldingen: 'alleenTekst',
    },
  })
})

test('laadt en bewaart wijzigingen in een leesprofiel en verwerpt niet-opgeslagen wijzigingen', async ({
  page,
}) => {
  type MockProfile = {
    _id: string
    studentId: string
    readingLevel: string
    genres: string[]
    themes: string[]
    desiredLength: 'short' | 'medium' | 'long'
    readingGoal: string
    answers: Record<string, string>
  }

  const { id: studentId, username, password, accessToken } = mockStudent
  const initialProfile: MockProfile = {
    _id: '000000000000000000000001',
    studentId,
    readingLevel: '2F',
    genres: ['Fantasy'],
    themes: ['detective'],
    desiredLength: 'short',
    readingGoal: 'Een boek per maand lezen',
    answers: {
      leeservaring: 'spanning',
      waargebeurdOfFictie: 'fictie',
      tekstOfAfbeeldingen: 'alleenTekst',
    },
  }
  let storedProfile = { ...initialProfile }
  const loginRequests: unknown[] = []
  const saveRequests: unknown[] = []

  await page.route('http://localhost:3000/**', async (route) => {
    const { pathname } = new URL(route.request().url())
    const method = route.request().method()

    if (pathname === '/auth/login' && method === 'POST') {
      loginRequests.push(route.request().postDataJSON())
      await route.fulfill({
        status: 200,
        json: { access_token: accessToken, refresh_token: 'test-refresh-token' },
      })
      return
    }

    if (pathname === `/profiel/${studentId}` && method === 'GET') {
      await route.fulfill({ status: 200, json: storedProfile })
      return
    }

    if (pathname === '/profiel' && method === 'POST') {
      const update = route.request().postDataJSON()
      saveRequests.push(update)
      storedProfile = { ...storedProfile, ...update }
      await route.fulfill({ status: 201, json: storedProfile })
      return
    }

    if (pathname === '/boek') {
      await route.fulfill({ status: 200, json: [] })
      return
    }

    if (pathname.startsWith('/readinglist/')) {
      await route.fulfill({ status: 200, json: { items: [] } })
      return
    }

    await route.fulfill({ status: 404, json: { message: 'Unexpected test request' } })
  })

  const loginAndOpenProfile = async () => {
    await page.goto('/')
    await page.getByLabel('Gebruikersnaam').fill(username)
    await page.getByLabel('Wachtwoord').fill(password)
    await page.getByRole('button', { name: /Inloggen/ }).click()
    await expect(page).toHaveURL(/\/literature$/)
    await page.getByRole('button', { name: 'Gebruikersmenu' }).click()
    await page.getByRole('menuitem', { name: 'Mijn leesprofiel' }).click()
    await expect(page.getByRole('heading', { name: 'Mijn leesprofiel' })).toBeVisible()
  }

  const expectVisibleProfile = async (profile: MockProfile) => {
    await expect(page.getByRole('radio', { name: profile.readingLevel, exact: true })).toBeChecked()
    for (const genre of profile.genres) {
      await expect(page.getByRole('checkbox', { name: genre, exact: true })).toBeChecked()
    }
    for (const theme of profile.themes) {
      await expect(page.getByRole('checkbox', { name: theme, exact: true })).toBeChecked()
    }
    await expect(
      page.getByRole('radio', {
        name: { short: 'Kort', medium: 'Middellang', long: 'Lang' }[profile.desiredLength],
        exact: true,
      }),
    ).toBeChecked()
    await expect(page.getByLabel('Mijn leesdoel')).toHaveValue(profile.readingGoal)
    await expect(page.getByRole('radio', { name: 'Spanning', exact: true })).toBeChecked()
    await expect(
      page.getByRole('radio', {
        name: profile.answers.waargebeurdOfFictie === 'fictie' ? 'Fictie' : 'Waargebeurd',
        exact: true,
      }),
    ).toBeChecked()
    await expect(
      page.getByRole('radio', {
        name:
          profile.answers.tekstOfAfbeeldingen === 'alleenTekst'
            ? 'Alleen tekst'
            : 'Met afbeeldingen',
        exact: true,
      }),
    ).toBeChecked()
  }

  const logout = async () => {
    await page.getByRole('button', { name: 'Gebruikersmenu' }).click()
    await page.getByRole('menuitem', { name: 'Uitloggen' }).click()
    await expect(page.getByRole('heading', { name: 'Inloggen' })).toBeVisible()
  }

  await loginAndOpenProfile()
  await expectVisibleProfile(initialProfile)

  const updateButton = page.getByRole('button', { name: 'Wijzigingen opslaan' })
  await page.getByRole('checkbox', { name: 'Fantasy', exact: true }).uncheck()
  await expect(updateButton).toBeDisabled()
  await expect(page.locator('.form-hint')).toContainText('Minstens één genre')

  await page.getByRole('checkbox', { name: 'detective', exact: true }).uncheck()
  await expect(updateButton).toBeDisabled()
  await expect(page.locator('.form-hint')).toContainText('Minstens één genre')
  await expect(page.locator('.form-hint')).toContainText('Minstens één thema')

  await page.getByRole('checkbox', { name: 'Fantasy', exact: true }).check()
  await page.getByRole('checkbox', { name: 'detective', exact: true }).check()
  await expect(updateButton).toBeEnabled()

  await page.getByRole('radio', { name: '3F', exact: true }).check()
  await updateButton.click()
  await expect(page.getByRole('status')).toHaveText('Je leesprofiel is opgeslagen.')

  await logout()
  await loginAndOpenProfile()
  await expectVisibleProfile(storedProfile)

  await page.getByRole('radio', { name: 'Lang', exact: true }).check()
  await expect(page.getByRole('radio', { name: 'Lang', exact: true })).toBeChecked()
  await logout()

  await loginAndOpenProfile()
  await expectVisibleProfile(storedProfile)

  expect(saveRequests).toHaveLength(1)
  expect(saveRequests[0]).toMatchObject({ readingLevel: '3F' })
})
