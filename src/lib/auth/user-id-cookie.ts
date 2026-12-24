import { createHmac, timingSafeEqual } from 'crypto'

export const USER_ID_COOKIE = '@ignitecall:userId'

export function getCookieSecret() {
  const secret = process.env.NEXTAUTH_SECRET

  if (!secret) {
    throw new Error(
      'NEXTAUTH_SECRET is not set: cannot sign or verify the user id cookie.',
    )
  }

  return secret
}

function createSignature(userId: string) {
  return createHmac('sha256', getCookieSecret())
    .update(userId)
    .digest('base64url')
}

export function signUserId(userId: string) {
  return `${userId}.${createSignature(userId)}`
}

// Returns the user id only if the signature is valid.
export function verifyUserId(cookieValue?: string) {
  const separator = cookieValue?.lastIndexOf('.') ?? -1

  if (!cookieValue || separator < 1) {
    return null
  }

  const userId = cookieValue.slice(0, separator)
  const signature = Buffer.from(cookieValue.slice(separator + 1))
  const expected = Buffer.from(createSignature(userId))

  if (
    signature.length !== expected.length ||
    !timingSafeEqual(signature, expected)
  ) {
    return null
  }

  return userId
}
