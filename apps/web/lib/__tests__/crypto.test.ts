import { encrypt, decrypt } from '../crypto'

// Mock environment variable
const originalEnv = process.env.ENCRYPTION_KEY

beforeAll(() => {
  process.env.ENCRYPTION_KEY = 'test-encryption-key-32-chars-long!!'
})

afterAll(() => {
  process.env.ENCRYPTION_KEY = originalEnv
})

describe('Crypto utilities', () => {
  it('should encrypt and decrypt text correctly', async () => {
    const originalText = 'test-refresh-token-12345'
    
    const encrypted = await encrypt(originalText)
    expect(encrypted).toBeTruthy()
    expect(encrypted).not.toBe(originalText)
    expect(encrypted.split(':')).toHaveLength(3) // iv:tag:encrypted
    
    const decrypted = await decrypt(encrypted)
    expect(decrypted).toBe(originalText)
  })

  it('should produce different ciphertext for same plaintext', async () => {
    const text = 'same-text'
    
    const encrypted1 = await encrypt(text)
    const encrypted2 = await encrypt(text)
    
    // Should be different due to random IV
    expect(encrypted1).not.toBe(encrypted2)
    
    // But both should decrypt to same value
    expect(await decrypt(encrypted1)).toBe(text)
    expect(await decrypt(encrypted2)).toBe(text)
  })

  it('should throw error for invalid encrypted data format', async () => {
    await expect(decrypt('invalid-format')).rejects.toThrow('Invalid encrypted data format')
  })
})