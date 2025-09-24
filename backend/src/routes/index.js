import express from 'express';
import authRoutes from './auth.js';
import modulesRoutes from './modules.js';
import progressRoutes from './progress.js';

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/modules', modulesRoutes);
router.use('/progress', progressRoutes);

export default router;