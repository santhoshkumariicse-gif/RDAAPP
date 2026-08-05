import { Router } from 'express';
import { VehicleController } from '../controllers/vehicle.controller';
import { authenticate, requireRole } from '../middlewares/auth.middleware';
import { upload } from '../middlewares/upload.middleware';
import { UserRole } from '@rda/database';

const router = Router();

router.use(authenticate);

// Publicly available (to authenticated users)
router.get('/types', VehicleController.listVehicleTypes);

// Driver Routes
router.post('/', requireRole([UserRole.DRIVER]), VehicleController.addVehicle);
router.get('/', requireRole([UserRole.DRIVER]), VehicleController.getMyVehicles);
router.post('/:id/document', requireRole([UserRole.DRIVER]), upload.single('document'), VehicleController.uploadDocument);
router.put('/:id/primary', requireRole([UserRole.DRIVER]), VehicleController.setPrimaryVehicle);

// Admin Routes
router.put('/admin/:id/status', requireRole([UserRole.ADMIN, UserRole.SUPER_ADMIN]), VehicleController.adminReviewVehicle);

export default router;
