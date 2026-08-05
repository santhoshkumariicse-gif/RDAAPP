import { Router } from 'express';
import { AdminController } from '../controllers/admin.controller';
import { authenticate, requireRole } from '../middlewares/auth.middleware';
import { UserRole } from '@rda/database';

const router = Router();

router.use(authenticate);
// Allow both ADMIN and SUPER_ADMIN
router.use(requireRole([UserRole.ADMIN, UserRole.SUPER_ADMIN]));

router.get('/users', AdminController.listUsers);
router.put('/users/:id/status', AdminController.updateUserStatus);

export default router;
