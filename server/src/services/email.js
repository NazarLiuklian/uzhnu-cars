import { Resend } from 'resend'

let resendClient = null

function getResendClient() {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) return null
  if (!resendClient) {
    resendClient = new Resend(apiKey)
  }
  return resendClient
}

function getSenderAddress() {
  return process.env.RESEND_FROM || 'onboarding@resend.dev'
}

function getAdminEmail() {
  return process.env.ADMIN_EMAIL || 'nazar.liuklian@student.uzhnu.edu.ua'
}

/**
 * Надсилання сповіщення адміністратору при створенні нового оголошення авто
 */
export async function sendNewCarAdminNotification(car) {
  try {
    const resend = getResendClient()
    if (!resend) {
      console.warn('[Resend] RESEND_API_KEY не налаштовано — лист адміну пропущено.')
      return { sent: false }
    }

    const adminEmail = getAdminEmail()
    const priceLine = car.price ? `<li><strong>Ціна:</strong> ${car.price}</li>` : ''

    const { error } = await resend.emails.send({
      from: getSenderAddress(),
      to: adminEmail,
      subject: `Нове авто на модерації: ${car.brand} ${car.model} (${car.year})`,
      html: `
        <h2>Нова заявка на додавання авто в каталог «УжНУ Cars»</h2>
        <ul>
          <li><strong>Марка:</strong> ${car.brand}</li>
          <li><strong>Модель:</strong> ${car.model}</li>
          <li><strong>Рік:</strong> ${car.year}</li>
          ${priceLine}
          <li><strong>Власник:</strong> ${car.teacher_name || car.owner || 'Не вказано'}</li>
          <li><strong>Кафедра:</strong> ${car.department || car.faculty || 'Не вказано'}</li>
        </ul>
        <p>Перевірте заявку в панелі адміністратора профілю.</p>
      `,
    })

    if (error) {
      console.warn('[Resend Warning] Помилка надсилання сповіщення адміну:', error.message)
      return { sent: false, error }
    }

    return { sent: true }
  } catch (err) {
    console.warn('[Resend Error] Виняток при надсиланні сповіщення адміну:', err.message)
    return { sent: false, error: err }
  }
}

/**
 * Надсилання 6-значного коду скидання пароля через Resend
 */
export async function sendPasswordResetEmail(toEmail, code) {
  try {
    const resend = getResendClient()
    if (!resend) {
      return { sent: false }
    }

    const { error } = await resend.emails.send({
      from: getSenderAddress(),
      to: toEmail,
      subject: 'Код скидання пароля — УжНУ Cars',
      html: `
        <p>Ваш одноразовий код для зміни пароля: <strong style="font-size: 18px;">${code}</strong></p>
        <p>Код дійсний протягом <strong>15 хвилин</strong>.</p>
      `,
    })

    if (error) {
      console.warn('[Resend Warning] Помилка надсилання коду скидання:', error.message)
      return { sent: false, error }
    }

    return { sent: true }
  } catch (err) {
    console.warn('[Resend Error] Виняток при надсиланні коду скидання:', err.message)
    return { sent: false, error: err }
  }
}
