import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { Prisma, type User } from '@prisma/client'
import { prisma } from '../../config/database.js'
import { AppError, notFound } from '../../utils/errors.js'

// Tests use the minimum cost so suites finish in reasonable time; production keeps 12.
const BCRYPT_ROUNDS = process.env.NODE_ENV === 'test' ? 4 : 12
const JWT_EXPIRES_IN = '7d'

// Compared against when the email is unknown, so login timing does not reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS)

const DEFAULT_STAGES = ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'] as const

const publicUserSelect = { id: true, name: true, email: true, avatarUrl: true, createdAt: true } as const

export function toPublicUser(user: Pick<User, 'id' | 'name' | 'email' | 'avatarUrl' | 'createdAt'>) {
  return { id: user.id, name: user.name, email: user.email, avatarUrl: user.avatarUrl, createdAt: user.createdAt }
}

export async function register(input: { name: string; email: string; password: string }) {
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS)
  try {
    return await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { name: input.name, email: input.email, passwordHash },
        select: publicUserSelect,
      })
      const workspace = await tx.workspace.create({ data: { name: `${input.name}'s workspace` } })
      await tx.workspaceMember.create({
        data: { workspaceId: workspace.id, userId: user.id, role: 'owner' },
      })
      await tx.pipelineStage.createMany({
        data: DEFAULT_STAGES.map((name, i) => ({
          workspaceId: workspace.id,
          name,
          position: i + 1,
          isWon: name === 'Won',
          isLost: name === 'Lost',
        })),
      })
      return user
    })
  } catch (err) {
    // Unique violation on users.email: a concurrent or repeated registration.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new AppError(409, 'CONFLICT', 'Email is already registered')
    }
    throw err
  }
}

export async function authenticate(email: string, password: string): Promise<User> {
  const user = await prisma.user.findUnique({ where: { email } })
  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH)
  if (!user || !valid) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password')
  }
  return user
}

export function signSessionToken(userId: string, jwtSecret: string) {
  return jwt.sign({ sub: userId }, jwtSecret, { expiresIn: JWT_EXPIRES_IN })
}

export async function getCurrentUser(userId: string, workspaceId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: publicUserSelect })
  if (!user) throw notFound('User not found')
  const membership = await prisma.workspaceMember.findFirst({
    where: { userId, workspaceId },
    select: { role: true, workspace: { select: { id: true, name: true } } },
  })
  if (!membership) throw notFound('Workspace not found')
  return {
    user,
    workspace: { id: membership.workspace.id, name: membership.workspace.name, role: membership.role },
  }
}
