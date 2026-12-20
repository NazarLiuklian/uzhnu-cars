// 1x1 transparent PNG binary in base64
const TINY_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='

describe('Add car E2E', () => {
  it('restricts access to /add-car for unauthenticated users', () => {
    cy.intercept('GET', '**/api/auth/me', { statusCode: 401, body: { error: 'Unauthorized' } })

    cy.visit('/add-car')
    cy.url().should('include', '/auth-gate')
    cy.contains('Потрібна авторизація').should('be.visible')
    cy.contains('a', 'Перейти до авторизації →').should('have.attr', 'href', '/login')
  })

  it('validates required fields and submits a new car after authentication', () => {
    const authUser = {
      id: 7,
      name: 'Олег Сидоренко',
      email: 'oleg@student.uzhnu.edu.ua',
      role: 'user',
    }

    const createdCar = {
      id: 101,
      brand: 'Skoda',
      model: 'Octavia',
      year: 2021,
      faculty: 'Кафедра ІПЗ',
      owner: 'Петренко Іван Васильович',
      fuel: 'Дизель',
      status: 'pending',
    }

    cy.intercept('GET', '**/api/auth/me', {
      statusCode: 200,
      body: { user: authUser },
    }).as('getMe')
    cy.intercept('GET', /\/api\/cars(\?.*)?$/, {
      statusCode: 200,
      body: { cars: [], total: 0, page: 1, totalPages: 1, limit: 9 },
    }).as('getCars')

    let myCarsCalls = 0
    cy.intercept('GET', '**/api/cars/my', (req) => {
      myCarsCalls += 1
      req.reply({
        statusCode: 200,
        body: myCarsCalls === 1 ? [] : [createdCar],
      })
    }).as('getMyCars')

    cy.intercept('POST', '**/api/cars', {
      statusCode: 201,
      body: { car: createdCar },
    }).as('createCar')

    cy.visit('/', {
      onBeforeLoad(win) {
        win.localStorage.setItem('uzhnu_cars_token', 'valid-jwt-token')
      },
    })

    cy.wait(['@getMe', '@getCars'])
    cy.contains('a', 'Додати авто').click()
    cy.wait('@getMyCars')
    cy.contains('Запропонувати авто викладача').should('be.visible')

    // Trigger validation on empty submit
    cy.contains('button', 'Надіслати на модерацію').click()
    cy.contains('Будь ласка, введіть ПІБ викладача').should('be.visible')
    cy.contains('Оберіть кафедру або підрозділ зі списку').should('be.visible')
    cy.contains('Вкажіть марку та модель автомобіля').should('be.visible')
    cy.contains('Рік випуску повинен бути в діапазоні 1990–2026').should('be.visible')
    cy.contains('Вкажіть обʼєм двигуна або ємність батареї').should('be.visible')
    cy.contains('Вкажіть колір кузова').should('be.visible')
    cy.contains('Будь ласка, завантажте фотографію автомобіля').should('be.visible')

    // Fill all required fields
    cy.get('#ownerName').type('Петренко Іван Васильович')
    cy.get('#faculty').select('Кафедра ІПЗ')
    cy.get('#carModel').type('Skoda Octavia')
    cy.get('#year').type('2021')
    cy.get('#fuelType').select('Дизель')
    cy.get('#engineVolume').type('2.0 л')
    cy.get('#transmission').select('Автомат')
    cy.get('#bodyColor').type('Синій')
    cy.get('#notes').type('Тестова заявка Cypress')

    // Attach image file
    cy.get('#carImageInput').selectFile(
      {
        contents: Cypress.Buffer.from(TINY_PNG_BASE64, 'base64'),
        fileName: 'car.png',
        mimeType: 'image/png',
      },
      { force: true },
    )

    cy.get('img[alt="Попередній перегляд автомобіля"]').should('be.visible')

    cy.contains('button', 'Надіслати на модерацію').click()
    cy.wait('@createCar').its('request.body').should('include', {
      brand: 'Skoda',
      model: 'Octavia',
      year: 2021,
      faculty: 'Кафедра ІПЗ',
    })

    cy.get('[role="dialog"]').should('be.visible')
    cy.contains('Skoda Octavia (2021)').should('be.visible')
  })
})
