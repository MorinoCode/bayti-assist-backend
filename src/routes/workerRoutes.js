import express from 'express';
import { sendInvitation, getMyWorkers, getSentInvitations, deleteInvitation, getWorkerInvitations, respondToInvitation, getEmploymentDetails, updateEmploymentDetails, requestPermission, getMyEmployers, respondToPermission, togglePermission, updateLocation, getWorkerLocation, updateHomeLocation } from '../controllers/workerController.js';
import { protect, employerOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/invite')
  .post(protect, employerOnly, sendInvitation);

router.route('/my-workers')
  .get(protect, employerOnly, getMyWorkers);

router.route('/sent-invitations')
  .get(protect, employerOnly, getSentInvitations);

router.route('/invitation/:id')
  .delete(protect, employerOnly, deleteInvitation);

// Worker routes
router.route('/invitations')
  .get(protect, getWorkerInvitations);

router.route('/invitation/:id/respond')
  .put(protect, respondToInvitation);

// Employment management
router.route('/employment/:id')
  .get(protect, getEmploymentDetails)
  .put(protect, employerOnly, updateEmploymentDetails);

router.route('/employment/:id/request-permission')
  .post(protect, employerOnly, requestPermission);

router.route('/employment/:id/home')
  .put(protect, employerOnly, updateHomeLocation);

router.route('/employment/:id/toggle-permission')
  .put(protect, employerOnly, togglePermission);

// Worker side employment management
router.route('/my-employers')
  .get(protect, getMyEmployers);

router.route('/employment/:id/permission')
  .put(protect, respondToPermission);

router.route('/location')
  .put(protect, updateLocation);

router.route('/location/:workerId')
  .get(protect, employerOnly, getWorkerLocation);

export default router;
