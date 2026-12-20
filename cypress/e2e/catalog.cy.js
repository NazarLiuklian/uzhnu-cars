const mockCars = [
  {
    id: 1,
    brand: 'BMW',
    model: '3 Series',
    year: 2019,
    faculty: 'Кафедра ІПЗ',
    owner: 'Бучук Р. Ю.',
    fuel: 'Бензин',
    engineVolume: '2.0 л',
    transmission: 'Автомат',
    color: 'Чорний',
    notes: 'Охайний стан',
    imageUrl: '',
    imageText: '[ Фото Авто BMW ]',
  },
  {
    id: 2,
    brand: 'Audi',
    model: 'A6',
    year: 2018,
    faculty: 'Кафедра ІСТ',
    owner: 'Білак Ю. Ю.',
    fuel: 'Дизель',
    engineVolume: '3.0 л',
    transmission: 'Автомат',
    color: 'Сірий',
    notes: '',
    imageUrl: '',
    imageText: '[ Фото Авто Audi ]',
  },
  {
    id: 3,
    brand: 'Nissan',
    model: 'Leaf',
    year: 2021,
    faculty: 'Кафедра ІПЗ',
    owner: 'Мельник О. О.',
    fuel: 'Електро',
    engineVolume: '40 кВт·год',
    transmission: 'Автомат',
    color: 'Білий',
    notes: '',
    imageUrl: '',
    imageText: '[ Фото Авто Nissan Leaf ]',
  },
]

describe('Catalog page E2E', () => {
  beforeEach(() => {
    cy.intercept('GET', /\/api\/cars(\?.*)?$/, (req) => {
      const search = (req.query.search || '').toString().toLowerCase().trim()
      const faculty = (req.query.faculty || '').toString().trim()
      const fuel = (req.query.fuel || '').toString().trim()

      const filtered = mockCars.filter((car) => {
        if (search) {
          const matches =
            car.brand.toLowerCase().includes(search) ||
            car.model.toLowerCase().includes(search) ||
            car.owner.toLowerCase().includes(search) ||
            car.faculty.toLowerCase().includes(search)
          if (!matches) return false
        }
        if (faculty && car.faculty !== faculty) return false
        if (fuel && !car.fuel.toLowerCase().includes(fuel.toLowerCase())) return false
        return true
      })

      req.reply({
        statusCode: 200,
        body: {
          cars: filtered,
          total: filtered.length,
          page: Number(req.query.page || 1),
          totalPages: 1,
          limit: Number(req.query.limit || 9),
        },
      })
    }).as('getCars')
    cy.intercept('GET', '**/api/auth/me', { statusCode: 401, body: { error: 'Unauthorized' } })
  })

  it('loads catalog and displays car cards', () => {
    cy.visit('/')
    cy.wait('@getCars')

    cy.contains('BMW 3 Series').should('be.visible')
    cy.contains('Audi A6').should('be.visible')
    cy.contains('Nissan Leaf').should('be.visible')
  })

  it('performs live search, shows empty state, and resets filters', () => {
    cy.visit('/')
    cy.wait('@getCars')

    const searchInput = cy.get('input[placeholder="Пошук за прізвищем або маркою..."]')
    searchInput.type('Tesla')

    cy.contains('Автомобілів за заданими параметрами не знайдено').should('be.visible')
    cy.contains('button', 'Скинути всі фільтри').click()

    cy.contains('BMW 3 Series').should('be.visible')
    cy.contains('Audi A6').should('be.visible')
    cy.contains('Nissan Leaf').should('be.visible')

    cy.get('input[placeholder="Пошук за прізвищем або маркою..."]').type('Audi')
    cy.contains('Audi A6').should('be.visible')
    cy.contains('BMW 3 Series').should('not.exist')
  })

  it('filters by department and fuel type', () => {
    cy.visit('/')
    cy.wait('@getCars')

    cy.contains('button', 'Кафедра ІПЗ').click()
    cy.contains('BMW 3 Series').should('be.visible')
    cy.contains('Nissan Leaf').should('be.visible')
    cy.contains('Audi A6').should('not.exist')

    cy.contains('button', 'Електро').click()
    cy.contains('Nissan Leaf').should('be.visible')
    cy.contains('BMW 3 Series').should('not.exist')

    cy.contains('button', 'Скинути').click()
    cy.contains('Audi A6').should('be.visible')
    cy.contains('BMW 3 Series').should('be.visible')
  })

  it('adds a car to favorites for authenticated user', () => {
    cy.intercept('GET', '**/api/auth/me', {
      statusCode: 200,
      body: {
        user: { id: 1, name: 'Тестовий Студент', email: 'test@uzhnu.edu.ua', role: 'user' },
      },
    }).as('getMe')
    cy.intercept('GET', '**/api/favorites', { statusCode: 200, body: [] }).as('getFavorites')
    cy.intercept('POST', '**/api/favorites/1/toggle', {
      statusCode: 200,
      body: { favorites: [1] },
    }).as('toggleFavorite')

    cy.visit('/', {
      onBeforeLoad(win) {
        win.localStorage.setItem('uzhnu_cars_token', 'mock-jwt-token')
      },
    })

    cy.wait(['@getMe', '@getCars', '@getFavorites'])

    cy.get('button[aria-label="Додати в обране"]').first().should('contain', '♡').click()
    cy.wait('@toggleFavorite')
    cy.get('button[aria-label="Додати в обране"]').first().should('contain', '♥')
  })

  it('opens car details modal and closes via close button, overlay click, and Escape', () => {
    cy.visit('/')
    cy.wait('@getCars')

    // Close via close button
    cy.contains('BMW 3 Series').click()
    cy.get('[role="dialog"]').should('be.visible').and('contain', 'BMW 3 Series (2019)')
    cy.get('button[aria-label="Закрити модальне вікно"]').click()
    cy.get('[role="dialog"]').should('not.exist')

    // Close via overlay click
    cy.contains('Audi A6').click()
    cy.get('[role="dialog"]').should('be.visible').and('contain', 'Audi A6 (2018)')
    cy.get('[role="dialog"]').click('topLeft')
    cy.get('[role="dialog"]').should('not.exist')

    // Close via Escape key
    cy.contains('Nissan Leaf').click()
    cy.get('[role="dialog"]').should('be.visible').and('contain', 'Nissan Leaf (2021)')
    cy.get('body').type('{esc}')
    cy.get('[role="dialog"]').should('not.exist')
  })
})
