import nacl from 'tweetnacl';
import { randomBytes } from 'crypto';

/**
 * Encryption utilities for end-to-end encryption
 * Uses TweetNaCl.js for authenticated encryption (secretbox)
 */

/**
 * Generate a new keypair for a user
 * Returns both public and secret keys
 */
export function generateKeyPair() {
  const keyPair = nacl.box.keyPair();
  return {
    publicKey: Buffer.from(keyPair.publicKey).toString('base64'),
    secretKey: Buffer.from(keyPair.secretKey).toString('base64'),
  };
}

/**
 * Generate a nonce for encryption (24 bytes)
 */
export function generateNonce(): string {
  return Buffer.from(nacl.randomBytes(nacl.box.nonceLength)).toString('base64');
}

/**
 * Encrypt data using a shared secret (secretbox)
 * Used for server-side encryption of sensitive data
 */
export function encryptData(data: string, secretKey: string): {
  ciphertext: string;
  nonce: string;
} {
  const nonce = nacl.randomBytes(nacl.secretbox.nonceLength);
  const key = Buffer.from(secretKey, 'base64');
  const message = Buffer.from(data, 'utf-8');

  const ciphertext = nacl.secretbox(message, nonce, key);

  return {
    ciphertext: Buffer.from(ciphertext).toString('base64'),
    nonce: Buffer.from(nonce).toString('base64'),
  };
}

/**
 * Decrypt data using a shared secret (secretbox)
 */
export function decryptData(
  ciphertext: string,
  nonce: string,
  secretKey: string
): string {
  const key = Buffer.from(secretKey, 'base64');
  const ciphertextBytes = Buffer.from(ciphertext, 'base64');
  const nonceBytes = Buffer.from(nonce, 'base64');

  const plaintext = nacl.secretbox.open(ciphertextBytes, nonceBytes, key);

  if (!plaintext) {
    throw new Error('Decryption failed: Invalid ciphertext or key');
  }

  return Buffer.from(plaintext).toString('utf-8');
}

/**
 * Encrypt data for a specific recipient using their public key
 * Uses box (public-key authenticated encryption)
 */
export function encryptForRecipient(
  data: string,
  recipientPublicKey: string,
  senderSecretKey: string
): {
  ciphertext: string;
  nonce: string;
} {
  const nonce = nacl.randomBytes(nacl.box.nonceLength);
  const message = Buffer.from(data, 'utf-8');
  const publicKey = Buffer.from(recipientPublicKey, 'base64');
  const secretKey = Buffer.from(senderSecretKey, 'base64');

  const ciphertext = nacl.box(message, nonce, publicKey, secretKey);

  return {
    ciphertext: Buffer.from(ciphertext).toString('base64'),
    nonce: Buffer.from(nonce).toString('base64'),
  };
}

/**
 * Decrypt data encrypted with encryptForRecipient
 */
export function decryptFromSender(
  ciphertext: string,
  nonce: string,
  senderPublicKey: string,
  recipientSecretKey: string
): string {
  const ciphertextBytes = Buffer.from(ciphertext, 'base64');
  const nonceBytes = Buffer.from(nonce, 'base64');
  const publicKey = Buffer.from(senderPublicKey, 'base64');
  const secretKey = Buffer.from(recipientSecretKey, 'base64');

  const plaintext = nacl.box.open(ciphertextBytes, nonceBytes, publicKey, secretKey);

  if (!plaintext) {
    throw new Error('Decryption failed: Invalid ciphertext or keys');
  }

  return Buffer.from(plaintext).toString('utf-8');
}

/**
 * Create a hash of data for integrity verification
 */
export function hashData(data: string): string {
  const hash = nacl.hash(Buffer.from(data, 'utf-8'));
  return Buffer.from(hash).toString('base64');
}

/**
 * Verify a hash
 */
export function verifyHash(data: string, hash: string): boolean {
  const computedHash = hashData(data);
  return computedHash === hash;
}

/**
 * Generate a shared secret key for symmetric encryption
 */
export function generateSharedSecret(): string {
  return Buffer.from(nacl.randomBytes(nacl.secretbox.keyLength)).toString('base64');
}
