describe('Authentication E2E', () => {
  beforeEach(() => {
    cy.intercept('GET', /\/api\/cars(\?.*)?$/, {
      statusCode: 200,
      body: { cars: [], total: 0, page: 1, totalPages: 1, limit: 9 },
    })
  })

  it('validates login form empty fields', () => {
    cy.visit('/login')
    cy.contains('button', 'Увійти та продовжити →').click()

    cy.contains('Будь ласка, введіть електронну пошту').should('be.visible')
    cy.contains('Будь ласка, введіть пароль').should('be.visible')
  })

  it('validates registration form (@uzhnu.edu.ua email, password length, and password match)', () => {
    cy.visit('/login')
    cy.contains('button', 'Створити акаунт').click()

    cy.get('#name').type('Іван Петренко')
    cy.get('#email').type('ivan@gmail.com')
    cy.get('#password').type('123')
    cy.get('#confirmPassword').type('456')

    cy.contains('button', 'Зареєструватися та продовжити →').click()

    cy.contains(
      'Реєстрація дозволена лише для поштових скриньок УжНУ (@uzhnu.edu.ua або @student.uzhnu.edu.ua)',
    ).should('be.visible')
    cy.contains('Пароль повинен містити щонайменше 6 символів').should('be.visible')
    cy.contains('Паролі не співпадають').should('be.visible')
  })

  it('registers a new user with valid UzhNU email', () => {
    const newUser = {
      id: 10,
      name: 'Іван Петренко',
      email: 'ivan@student.uzhnu.edu.ua',
      role: 'user',
    }

    cy.intercept('POST', '**/api/auth/register', {
      statusCode: 201,
      body: { token: 'reg-jwt-token', user: newUser },
    }).as('registerReq')

    cy.visit('/login')
    cy.contains('button', 'Створити акаунт').click()

    cy.get('#name').type('Іван Петренко')
    cy.get('#email').type('ivan@student.uzhnu.edu.ua')
    cy.get('#password').type('password123')
    cy.get('#confirmPassword').type('password123')

    cy.contains('button', 'Зареєструватися та продовжити →').click()
    cy.wait('@registerReq')

    cy.url().should('include', '/profile')
    cy.get('input[value="Іван"]').should('be.visible')
    cy.get('input[value="ivan@student.uzhnu.edu.ua"]').should('be.visible')
  })

  it('logs in, preserves session across cy.reload(), and logs out', () => {
    const user = {
      id: 5,
      name: 'Марія Коваль',
      email: 'maria@uzhnu.edu.ua',
      role: 'user',
    }

    cy.intercept('POST', '**/api/auth/login', {
      statusCode: 200,
      body: { token: 'login-jwt-token', user },
    }).as('loginReq')

    cy.intercept('GET', '**/api/auth/me', {
      statusCode: 200,
      body: { user },
    }).as('getMe')

    cy.intercept('GET', '**/api/favorites', {
      statusCode: 200,
      body: [],
    })

    cy.visit('/login')
    cy.get('#email').type('maria@uzhnu.edu.ua')
    cy.get('#password').type('secret123')
    cy.contains('button', 'Увійти та продовжити →').click()

    cy.wait('@loginReq')
    cy.url().should('include', '/profile')
    cy.get('input[value="Марія"]').should('be.visible')

    // Navigate to catalog, reload, and verify session is preserved
    cy.contains('a', 'Каталог').click()
    cy.reload()
    cy.wait('@getMe')
    cy.contains('Марія Коваль').should('be.visible')
    cy.contains('a', 'Увійти').should('not.exist')

    // Go back to profile and logout
    cy.contains('a', 'Марія Коваль').click()
    cy.url().should('include', '/profile')
    cy.contains('button', 'Вийти з акаунту').click()
    cy.url().should('include', '/login')
    cy.contains('h1', 'Вхід в систему').should('be.visible')
    cy.visit('/')
    cy.contains('a', 'Увійти').should('be.visible')
  })
})
