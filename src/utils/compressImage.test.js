import { beforeEach, describe, expect, it, vi } from 'vitest'
import { compressImage } from './compressImage'

describe('compressImage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:mock-url'),
      revokeObjectURL: vi.fn(),
    })
  })

  it('throws error when file is missing or not an image', async () => {
    await expect(compressImage(null)).rejects.toThrow('Будь ласка, виберіть файл зображення')

    const textFile = new File(['hello'], 'doc.txt', { type: 'text/plain' })
    await expect(compressImage(textFile)).rejects.toThrow('Будь ласка, виберіть файл зображення')
  })

  it('compresses a valid image file and revokes object URL', async () => {
    const mockCtx = {
      clearRect: vi.fn(),
      drawImage: vi.fn(),
    }
    const mockCanvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => mockCtx),
      toDataURL: vi.fn(() => 'data:image/jpeg;base64,compressed'),
    }
    const originalCreateElement = document.createElement.bind(document)
    vi.spyOn(document, 'createElement').mockImplementation((tag) => {
      if (tag === 'canvas') return mockCanvas
      return originalCreateElement(tag)
    })

    class MockImage {
      constructor() {
        this.naturalWidth = 1600
        this.naturalHeight = 1200
      }
      set src(_val) {
        queueMicrotask(() => this.onload?.())
      }
    }
    vi.stubGlobal('Image', MockImage)

    const imgFile = new File(['img'], 'car.jpg', { type: 'image/jpeg' })
    const result = await compressImage(imgFile)

    expect(result).toBe('data:image/jpeg;base64,compressed')
    expect(mockCanvas.width).toBe(800)
    expect(mockCanvas.height).toBe(600)
    expect(mockCtx.drawImage).toHaveBeenCalled()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-url')
  })

  it('throws error when image fails to load', async () => {
    class FailingImage {
      set src(_val) {
        queueMicrotask(() => this.onerror?.())
      }
    }
    vi.stubGlobal('Image', FailingImage)

    const imgFile = new File(['bad'], 'bad.png', { type: 'image/png' })
    await expect(compressImage(imgFile)).rejects.toThrow('Не вдалося завантажити зображення')
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-url')
  })

  it('reduces quality and dimensions if data URL exceeds max size, and throws if still too large', async () => {
    const hugeDataUrl = 'data:image/jpeg;base64,' + 'A'.repeat(110 * 1024)
    const mockCtx = { clearRect: vi.fn(), drawImage: vi.fn() }
    const mockCanvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => mockCtx),
      toDataURL: vi.fn(() => hugeDataUrl),
    }
    const originalCreateElement = document.createElement.bind(document)
    vi.spyOn(document, 'createElement').mockImplementation((tag) => {
      if (tag === 'canvas') return mockCanvas
      return originalCreateElement(tag)
    })

    class MockImage {
      constructor() {
        this.naturalWidth = 1000
        this.naturalHeight = 1000
      }
      set src(_val) {
        queueMicrotask(() => this.onload?.())
      }
    }
    vi.stubGlobal('Image', MockImage)

    const imgFile = new File(['img'], 'huge.jpg', { type: 'image/jpeg' })
    await expect(compressImage(imgFile)).rejects.toThrow(
      'Не вдалося стиснути зображення до допустимого розміру',
    )
    expect(mockCanvas.toDataURL.mock.calls.length).toBeGreaterThan(3)
  })
})
