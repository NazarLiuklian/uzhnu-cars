import { Router } from 'express'
import multer from 'multer'
import { createClient } from '@supabase/supabase-js'
import { authMiddleware } from '../middleware/auth.js'

export const uploadRouter = Router()

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5 МБ

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(new Error('Дозволені лише зображення у форматах JPG, PNG або WEBP'))
      return
    }
    cb(null, true)
  },
})

function getSupabaseClient() {
  const url = process.env.SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceRoleKey) {
    return null
  }
  return createClient(url, serviceRoleKey)
}

/**
 * POST /api/upload
 * Завантаження фото автомобіля у публічний бакет Supabase Storage ('cars')
 */
uploadRouter.post('/', authMiddleware, (req, res) => {
  upload.single('file')(req, res, async (multerErr) => {
    if (multerErr) {
      if (multerErr.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'Розмір файлу не повинен перевищувати 5 МБ' })
      }
      return res.status(400).json({ error: multerErr.message || 'Помилка завантаження файлу' })
    }

    if (!req.file) {
      return res.status(400).json({ error: 'Файл не передано' })
    }

    const supabase = getSupabaseClient()
    if (!supabase) {
      return res.status(500).json({
        error:
          'Supabase Storage не налаштовано на сервері (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY)',
      })
    }

    try {
      const safeName = (req.file.originalname || 'car.jpg')
        .toLowerCase()
        .replace(/[^a-z0-9.\-_]/g, '-')
      const filePath = `${Date.now()}-${safeName}`

      const { error: uploadError } = await supabase.storage
        .from('cars')
        .upload(filePath, req.file.buffer, {
          contentType: req.file.mimetype,
          upsert: false,
        })

      if (uploadError) {
        console.error('[Supabase Upload Error]:', uploadError)
        return res.status(500).json({ error: 'Не вдалося зберегти фото у Supabase Storage' })
      }

      const { data } = supabase.storage.from('cars').getPublicUrl(filePath)
      return res.status(201).json({
        url: data.publicUrl,
        path: filePath,
      })
    } catch (error) {
      console.error('[Upload Route Error]:', error)
      return res.status(500).json({ error: 'Внутрішня помилка при завантаженні зображення' })
    }
  })
})
