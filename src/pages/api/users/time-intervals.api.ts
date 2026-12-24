import { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth'

import { z } from 'zod'

import { buildNextAuthOptions } from '../auth/[...nextauth].api'
import { prisma } from '../../../lib/prisma'

const minutesSchema = z.number().int().min(0).max(1440)

const timeIntervalsBodySchema = z.object({
  // zod 3 validates every item of an oversized array even with .max()
  // (GHSA-mrhx-c7xc-m3w5), so anything longer than a week is cut beforehand.
  intervals: z.preprocess(
    (value) => (Array.isArray(value) && value.length > 7 ? null : value),
    z.array(
      z.object({
        weekDay: z.number().int().min(0).max(6),
        startTimeInMinutes: minutesSchema,
        endTimeInMinutes: minutesSchema,
      }),
    ),
  ),
})

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== 'POST') {
    return res.status(405).end()
  }

  const session = await getServerSession(
    req,
    res,
    buildNextAuthOptions(req, res),
  )
  if (!session) {
    return res.status(401).end()
  }

  const body = timeIntervalsBodySchema.safeParse(req.body)

  if (!body.success) {
    return res.status(400).json({ message: 'Invalid request body.' })
  }

  const { intervals } = body.data

  await Promise.all(
    intervals.map((interval) => {
      return prisma.userTimeInterval.create({
        data: {
          week_day: interval.weekDay,
          time_start_in_minutes: interval.startTimeInMinutes,
          time_end_in_minutes: interval.endTimeInMinutes,
          user_id: session.user?.id,
        },
      })
    }),
  )

  return res.status(201).end()
}
