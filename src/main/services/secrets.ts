/** 密文存取：safeStorage 加密后以 base64 落 app_kv；加密不可用时走 plain: 前缀的兜底（仅本机库内）。 */
import { safeStorage } from 'electron'

export async function encryptSecret(plain: string): Promise<string> {
  if (!plain) return ''
  try {
    if (safeStorage.isEncryptionAvailable()) {
      const encrypted = await safeStorage.encryptStringAsync(plain)
      return encrypted.toString('base64')
    }
  } catch {
    // 加密不可用时走明文兜底（仅本机库内）
  }
  return 'plain:' + Buffer.from(plain, 'utf8').toString('base64')
}

export async function decryptSecret(stored: string): Promise<string> {
  if (!stored) return ''
  if (stored.startsWith('plain:')) {
    return Buffer.from(stored.slice(6), 'base64').toString('utf8')
  }
  try {
    const plain = await safeStorage.decryptStringAsync(Buffer.from(stored, 'base64'))
    return plain.result
  } catch {
    return ''
  }
}
