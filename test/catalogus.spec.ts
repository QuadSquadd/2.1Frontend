import { expect, test } from '@playwright/test';
import type { Literature } from '../src/api/generated/bookie.ts';

const accessToken =
  'e30.eyJyb2xlIjoiU1RVREVOVCIsInN0dWRlbnRJZCI6IjAwMDAwMDAwLTAwMDAtNDAwMC04MDAwLTAwMDAwMDAwMDAwMSJ9.test-signature';

const boundaryLengths: Record<number, number> = {
  1: 150,
  2: 151,
  3: 300,
  4: 301,
};

const mockBooks: Literature[] = Array.from({ length: 31 }, (_, index) => {
  const number = index + 1
  const length = boundaryLengths[number] ?? (
    number % 3 === 0 ? 100 : number % 3 === 1 ? 200 : 350
  )

  return {
    _id: String(number),
    title: `Boek ${String(number).padStart(2, '0')}`,
    author: `Auteur ${number}`,
    type: 'Book',
    description: `Korte beschrijving van boek ${number}.`,
    level: number % 2 === 0 ? '2F' : '3F',
    genre: number <= 8 ? ['Fantasy'] : ['Thriller'],
    length,
  }
})

test('pagineert, filtert en toont titel en beschrijving in de catalogus', async ({ page }) => {
  await page.addInitScript((token) => {
    sessionStorage.setItem('access_token', token)
  }, accessToken)

  await page.route('http://localhost:3000/**', async (route) => {
    const { pathname } = new URL(route.request().url())

    if (pathname === '/boek') {
      await route.fulfill({ status: 200, json: mockBooks })
      return
    }

    if (pathname.startsWith('/readinglist/')) {
      await route.fulfill({ status: 200, json: { items: [] } })
      return
    }

    await route.fulfill({ status: 404, json: { message: 'Unexpected test request' } })
  })

  const expectBooksOnPage = async (books: Literature[]) => {
    const cards = page.locator('.literature-item')
    await expect(cards).toHaveCount(books.length)

    for (const [index, book] of books.entries()) {
      await expect(cards.nth(index).getByRole('heading', { name: book.title, exact: true }))
        .toBeVisible()
      await expect(cards.nth(index).locator('.literature-description'))
        .toHaveText(book.description)
    }
  }

  const pagination = page.getByRole('navigation', { name: 'Paginering literatuur' })
  const genreFilter = page.getByLabel('Genre', { exact: true })
  const levelFilter = page.getByLabel('Niveau')
  const lengthFilter = page.getByLabel('Lengte')

  await page.goto('/literature')
  await expect(page.getByRole('heading', { name: 'Literatuur' })).toBeVisible()
  await expect(page.getByText('31 items', { exact: true })).toBeVisible()
  await expect(pagination).toContainText('1–15 van 31')
  await expectBooksOnPage(mockBooks.slice(0, 15))

  await pagination.getByRole('button', { name: 'Volgende' }).click()
  await expect(pagination).toContainText('16–30 van 31')
  await expectBooksOnPage(mockBooks.slice(15, 30))

  await pagination.getByRole('button', { name: 'Vorige' }).click()
  await expect(pagination).toContainText('1–15 van 31')
  await expectBooksOnPage(mockBooks.slice(0, 15))

  const fantasyBooks = mockBooks.filter((book) => book.genre?.includes('Fantasy'))
  await genreFilter.selectOption({ label: 'Fantasy' })
  await expect(page.getByText(`${fantasyBooks.length} items`, { exact: true })).toBeVisible()
  await expect(pagination).toContainText(`1–${fantasyBooks.length} van ${fantasyBooks.length}`)
  await expectBooksOnPage(fantasyBooks)

  await levelFilter.selectOption({ label: '2F' })
  const fantasyAt2F = mockBooks.filter((book) => book.genre!.includes('Fantasy') && book.level === '2F')
  await expect(page.getByText(`${fantasyAt2F.length} items`, { exact: true })).toBeVisible()
  await expectBooksOnPage(fantasyAt2F)

  await levelFilter.selectOption('')
  await lengthFilter.selectOption('medium')
  const fantasyMedium = mockBooks.filter(
    (book) => book.genre!.includes('Fantasy') && book.length! >= 151 && book.length! <= 300,
  )
  await expect(page.getByText(`${fantasyMedium.length} items`, { exact: true })).toBeVisible()
  await expectBooksOnPage(fantasyMedium)
  await expect(page.getByRole('heading', { name: 'Boek 02', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Boek 03', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Boek 01', exact: true })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Boek 04', exact: true })).toHaveCount(0)

  await lengthFilter.selectOption('long')
  const fantasyLong = mockBooks.filter(
    (book) => book.genre!.includes('Fantasy') && book.length! >= 301,
  )
  await expect(page.getByText(`${fantasyLong.length} items`, { exact: true })).toBeVisible()
  await expectBooksOnPage(fantasyLong)
  await expect(page.getByRole('heading', { name: 'Boek 04', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Boek 03', exact: true })).toHaveCount(0)

  await genreFilter.selectOption('')
  await lengthFilter.selectOption('')
  await expect(page.getByText('31 items', { exact: true })).toBeVisible()
  await expect(pagination).toContainText('1–15 van 31')
  await expectBooksOnPage(mockBooks.slice(0, 15))
})




