/** CRM 登录报文的 AES 加解密，与 CRM 前端 tools.js 的实现保持一致。 */
import { createCipheriv, createDecipheriv } from 'node:crypto'

// 固定密钥：key = base64("hYwy5Fs0neRUuM1Pf+/NjQ==") 的 ASCII 字节
const KEY = Buffer.from(
  Buffer.from('hYwy5Fs0neRUuM1Pf+/NjQ==', 'ascii').toString('base64'),
  'ascii',
)
const IV = Buffer.from('1234567890abcdef', 'ascii')

/** 密码加密：AES-256-CBC/PKCS7 → base64 → 再 base64。 */
export function encryptByAES(plain: string): string {
  const cipher = createCipheriv('aes-256-cbc', KEY, IV)
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  return Buffer.from(enc.toString('base64'), 'ascii').toString('base64')
}

/** 登录响应解密：外层 base64 → 内层 base64 → AES 解密出用户 JSON。 */
export function decryptByAES(wire: string): string {
  const inner = Buffer.from(wire, 'base64').toString('utf8')
  const decipher = createDecipheriv('aes-256-cbc', KEY, IV)
  return Buffer.concat([decipher.update(Buffer.from(inner, 'base64')), decipher.final()]).toString(
    'utf8',
  )
}
