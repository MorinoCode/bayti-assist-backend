import express from 'express';
import { authUser, registerUser, socialAuth, updateOnboarding } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Unified Email/Phone Auth
router.post('/login', authUser);
router.post('/register', registerUser);

// Social Auth
router.post('/social', socialAuth);

// Onboarding
router.put('/onboarding', protect, updateOnboarding);

export default router;
