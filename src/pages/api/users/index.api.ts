// Next.js API route support: https://nextjs.org/docs/api-routes/introduction

import { Prisma } from '@prisma/client'
import type { NextApiRequest, NextApiResponse } from 'next'
import { z } from 'zod'
import { prisma } from '../../../lib/prisma'
import { setCookie } from 'nookies'
import {
  getCookieSecret,
  signUserId,
  USER_ID_COOKIE,
} from '../../../lib/auth/user-id-cookie'

// Same rules as the form in src/pages/register, plus maximum lengths.
const createUserBodySchema = z.object({
  username: z
    .string()
    .min(3)
    .max(50)
    .regex(/^([a-z\\-]+)$/i)
    .transform((username) => username.toLocaleLowerCase()),
  name: z.string().min(3).max(100),
})

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== 'POST') {
    return res.status(405).end()
  }

  const body = createUserBodySchema.safeParse(req.body)

  if (!body.success) {
    return res.status(400).json({
      message: 'Invalid name or username.',
    })
  }

  const { name, username } = body.data

  // Fails before creating a user that could never be linked.
  getCookieSecret()

  const userExist = await prisma.user.findUnique({
    where: {
      username,
    },
  })

  if (userExist) {
    return res.status(400).json({
      message: 'Username already taken.',
    })
  }

  let user

  try {
    user = await prisma.user.create({
      data: {
        name,
        username,
      },
    })
  } catch (err) {
    // Another request took the username between the check and the insert.
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === 'P2002'
    ) {
      return res.status(400).json({
        message: 'Username already taken.',
      })
    }

    throw err
  }

  setCookie({ res }, USER_ID_COOKIE, signUserId(user.id), {
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  })

  return res.status(201).json({ name: user.name, username: user.username })
}
