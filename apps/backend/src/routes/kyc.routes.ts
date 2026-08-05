import { Router } from 'express';
import { KycController } from '../controllers/kyc.controller';
import { authenticate, requireRole } from '../middlewares/auth.middleware';
import { upload } from '../middlewares/upload.middleware';
import { UserRole } from '@rda/database';

const router = Router();

router.use(authenticate);

// Driver routes
router.post('/document', requireRole([UserRole.DRIVER]), upload.single('document'), KycController.uploadDocument);

// Admin routes
router.put('/admin/review/:kycId', requireRole([UserRole.ADMIN, UserRole.SUPER_ADMIN]), KycController.reviewKyc);

export default router;
