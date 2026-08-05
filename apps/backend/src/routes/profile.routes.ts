import { Router } from 'express';
import { ProfileController } from '../controllers/profile.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { upload } from '../middlewares/upload.middleware';

const router = Router();

router.use(authenticate);

router.get('/me', ProfileController.getProfile);
router.put('/me', ProfileController.updateProfile);
router.post('/me/photo', upload.single('photo'), ProfileController.uploadPhoto);
router.delete('/me/photo', ProfileController.deletePhoto);
router.delete('/me', ProfileController.deleteAccount);

export default router;
