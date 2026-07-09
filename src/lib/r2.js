/**
 * رفع الملفات إلى Cloudflare R2
 * يستخدم Cloudflare Worker كوسيط آمن
 */

const WORKER_URL = import.meta.env.VITE_CF_WORKER_URL
const PUBLIC_URL = import.meta.env.VITE_CF_R2_PUBLIC_URL

/**
 * رفع ملف إلى R2 عبر Cloudflare Worker
 * @param {File} file - الملف المراد رفعه
 * @param {string} path - مسار الحفظ في R2
 * @param {function} onProgress - دالة تتبع التقدم
 * @returns {Promise<string>} - رابط الملف بعد الرفع
 */
export async function uploadToR2(file, path, onProgress) {
  if (!WORKER_URL || WORKER_URL.includes('your-subdomain')) {
    // وضع التجربة: إرجاع رابط وهمي
    await simulateUpload(onProgress)
    return `${PUBLIC_URL || 'https://demo.r2.dev'}/${path}`
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    const formData = new FormData()
    formData.append('file', file)
    formData.append('path', path)

    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100))
      }
    })

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const resp = JSON.parse(xhr.responseText)
          resolve(resp.url || `${PUBLIC_URL}/${path}`)
        } catch {
          resolve(`${PUBLIC_URL}/${path}`)
        }
      } else {
        reject(new Error(`فشل رفع الملف: ${xhr.status}`))
      }
    })

    xhr.addEventListener('error', () => reject(new Error('خطأ في الشبكة أثناء رفع الملف')))
    xhr.open('POST', WORKER_URL)
    xhr.send(formData)
  })
}

/**
 * محاكاة الرفع للتجربة بدون backend حقيقي
 */
async function simulateUpload(onProgress) {
  for (let i = 0; i <= 100; i += 10) {
    await new Promise(r => setTimeout(r, 80))
    if (onProgress) onProgress(i)
  }
}

/**
 * توليد مسار فريد للملف
 */
export function generateFilePath(docId, fileName) {
  const ext = fileName.split('.').pop()
  const timestamp = Date.now()
  return `docs/${docId}/${timestamp}.${ext}`
}

/**
 * حذف ملف من R2
 */
export async function deleteFromR2(path) {
  if (!WORKER_URL || WORKER_URL.includes('your-subdomain')) return

  try {
    await fetch(`${WORKER_URL}?path=${encodeURIComponent(path)}`, {
      method: 'DELETE',
    })
  } catch (err) {
    console.error('خطأ في حذف الملف:', err)
  }
}
