import express from 'express';
import { 
  getUserProfile, 
  updateUserProfile, 
  changePassword, 
  deleteAccount 
} from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/profile')
  .get(protect, getUserProfile)
  .put(protect, updateUserProfile);

router.put('/change-password', protect, changePassword);
router.delete('/delete-account', protect, deleteAccount);

export default router;
