import type { Request, Response } from 'express'

// Express 5 types params as string | string[]; route validation has already ensured a single value.
export const idOf = (req: Request) => req.params.id as string

// Express 5 makes req.query read-only, so validated query values live in res.locals.query.
export const queryOf = <T>(res: Response) => res.locals.query as T
