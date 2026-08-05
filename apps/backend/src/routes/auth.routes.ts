import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { validateRequest } from '../middlewares/validate.middleware';
import { z } from 'zod';

const router = Router();

const driverRegisterSchema = z.object({
  body: z.object({
    phone: z.string().min(10),
    email: z.string().email().optional(),
    name: z.string().min(2),
    password: z.string().min(8),
    otp: z.string().length(6)
  })
});

const ownerRegisterSchema = z.object({
  body: z.object({
    phone: z.string().min(10),
    email: z.string().email().optional(),
    name: z.string().min(2),
    businessName: z.string().optional(),
    password: z.string().min(8),
    otp: z.string().length(6)
  })
});

const loginSchema = z.object({
  body: z.object({
    identifier: z.string().min(3),
    password: z.string().min(1)
  })
});

router.post('/register/driver', validateRequest(driverRegisterSchema), AuthController.registerDriver);
router.post('/register/owner', validateRequest(ownerRegisterSchema), AuthController.registerOwner);
router.post('/login', validateRequest(loginSchema), AuthController.login);
router.get('/me', authenticate, AuthController.me);

export default router;
