describe('application navigation', () => {
  beforeEach(() => {
    cy.intercept('GET', /\/api\/cars(\?.*)?$/, {
      statusCode: 200,
      body: { cars: [], total: 0, page: 1, totalPages: 1, limit: 9 },
    })
    cy.intercept('GET', '**/api/stats', {
      statusCode: 200,
      body: {
        engineRatio: { electro: 25, ice: 75 },
        topBrands: [],
        topDepartments: [],
        fuelDistribution: [],
        counters: { totalCars: 0, pendingCars: 0, uniqueBrands: 0, averageYear: 2020 },
      },
    })
    cy.visit('/')
  })

  it('opens the catalog and navigates to statistics', () => {
    cy.contains('Каталог').should('be.visible')
    cy.contains('Статистика').click()
    cy.url().should('include', '/stats')
    cy.contains('Аналітика автопарку УжНУ').should('be.visible')
  })

  it('navigates through guest redirect and login', () => {
    cy.intercept('POST', '**/api/auth/login', {
      statusCode: 200,
      body: {
        token: 'nav-jwt-token',
        user: { id: 1, name: 'Тестовий Користувач', email: 'test@uzhnu.edu.ua', role: 'user' },
      },
    }).as('loginReq')
    cy.intercept('GET', '**/api/cars/my', { statusCode: 200, body: [] })

    cy.contains('Додати авто').click()
    cy.contains('Потрібна авторизація').should('be.visible')
    cy.contains('Перейти до авторизації →').click()
    cy.contains('Вхід в систему').should('be.visible')
    cy.get('#email').type('test@uzhnu.edu.ua')
    cy.get('#password').type('password123')
    cy.contains('Увійти та продовжити →').click()
    cy.wait('@loginReq')
    cy.contains('Запропонувати авто викладача').should('be.visible')
  })
})
