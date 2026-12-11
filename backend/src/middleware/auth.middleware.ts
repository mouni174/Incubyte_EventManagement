import type { RequestHandler } from 'express';
import jwt, { JsonWebTokenError } from 'jsonwebtoken';
import { getJwtSecret } from '../config/jwt';

export type UserRole = 'USER' | 'ADMIN';

export interface AuthenticatedUser {
  userId: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthenticatedUser;
    }
  }
}

const unauthorized = {
  status: 'error',
  message: 'Authentication required',
};

export const authenticateToken: RequestHandler = (req, res, next) => {
  const authorization = req.get('authorization');
  const tokenMatch = authorization?.match(/^Bearer\s+(\S+)$/i);

  if (!tokenMatch) {
    return res.status(401).json(unauthorized);
  }

  try {
    const payload = jwt.verify(tokenMatch[1], getJwtSecret(), {
      algorithms: ['HS256'],
    });

    if (
      typeof payload === 'string' ||
      typeof payload.sub !== 'string' ||
      (payload.role !== 'USER' && payload.role !== 'ADMIN')
    ) {
      return res.status(401).json(unauthorized);
    }

    req.auth = {
      userId: payload.sub,
      role: payload.role,
    };

    return next();
  } catch (error) {
    if (error instanceof JsonWebTokenError) {
      return res.status(401).json(unauthorized);
    }

    return next(error);
  }
};

export const requireAdmin: RequestHandler = (req, res, next) => {
  if (!req.auth) {
    return res.status(401).json(unauthorized);
  }

  if (req.auth.role !== 'ADMIN') {
    return res.status(403).json({
      status: 'error',
      message: 'Forbidden',
    });
  }

  return next();
};
