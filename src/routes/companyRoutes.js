import express from 'express';
import {
  getCompanies,
  getCompanyWorkers,
  addWorker,
  updateWorker,
  deleteWorker
} from '../controllers/companyController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', getCompanies);
router.get('/:id/workers', getCompanyWorkers);
router.post('/workers', protect, addWorker);
router.put('/workers/:id', protect, updateWorker);
router.delete('/workers/:id', protect, deleteWorker);

export default router;
