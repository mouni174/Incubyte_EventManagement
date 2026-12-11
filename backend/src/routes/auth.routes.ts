import { Prisma, type User } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { getJwtSecret } from '../config/jwt';
import { prisma } from '../config/prisma';

const router = Router();
const passwordSchema = z
  .string()
  .min(8)
  .refine((password) => Buffer.byteLength(password, 'utf8') <= 72);
const emailSchema = z.string().trim().max(254).email().transform((email) => email.toLowerCase());
const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

const registerSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: emailSchema,
  password: passwordSchema,
});

const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

type TokenUser = Pick<User, 'id' | 'role'>;

function createToken(user: TokenUser, secret: string): string {
  return jwt.sign(
    { role: user.role },
    secret,
    {
      algorithm: 'HS256',
      expiresIn: '1h',
      subject: user.id,
    },
  );
}

function invalidBody(res: import('express').Response) {
  return res.status(400).json({
    status: 'error',
    message: 'Invalid request body',
  });
}

function invalidCredentials(res: import('express').Response) {
  return res.status(401).json({
    status: 'error',
    message: 'Invalid email or password',
  });
}

router.post('/register', async (req, res, next) => {
  const parsed = registerSchema.safeParse(req.body);

  if (!parsed.success) {
    return invalidBody(res);
  }

  const secret = getJwtSecret();
  const { name, email, password } = parsed.data;
  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existingUser) {
    return res.status(409).json({
      status: 'error',
      message: 'Email is already registered',
    });
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  try {
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
      },
      select: safeUserSelect,
    });

    return res.status(201).json({
      status: 'success',
      token: createToken(user, secret),
      user,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return res.status(409).json({
        status: 'error',
        message: 'Email is already registered',
      });
    }

    return next(error);
  }
});

router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);

  if (!parsed.success) {
    return invalidBody(res);
  }

  const secret = getJwtSecret();
  const { email, password } = parsed.data;
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      ...safeUserSelect,
      password: true,
    },
  });

  if (!user || !(await bcrypt.compare(password, user.password))) {
    return invalidCredentials(res);
  }

  const { password: _password, ...safeUser } = user;

  return res.status(200).json({
    status: 'success',
    token: createToken(user, secret),
    user: safeUser,
  });
});

export default router;
