import Invitation from '../models/invitationModel.js';
import User from '../models/userModel.js';
import Employment from '../models/employmentModel.js';

// @desc    Send invitation to a worker
// @route   POST /api/workers/invite
export const sendInvitation = async (req, res) => {
  try {
    const { workerId } = req.body;
    const employerId = req.user._id;

    // Check if worker exists (assuming workerId is the MongoDB _id for now)
    const worker = await User.findById(workerId);
    if (!worker || worker.role !== 'worker') {
      return res.status(404).json({ message: 'Worker not found' });
    }

    // Check if already invited
    const existingInvitation = await Invitation.findOne({ employer: employerId, workerId });
    if (existingInvitation) {
      return res.status(400).json({ message: 'Invitation already sent' });
    }

    const invitation = await Invitation.create({
      employer: employerId,
      workerId,
      status: 'pending'
    });

    res.status(201).json(invitation);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all active employments (workers) for an employer
// @route   GET /api/workers/my-workers
export const getMyWorkers = async (req, res) => {
  try {
    const employerId = req.user._id;
    
    const employments = await Employment.find({ 
      employer: employerId,
      status: 'active' 
    }).populate('worker', 'name email phone avatar lastLocation status');
    
    res.json(employments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all pending invitations sent by an employer
// @route   GET /api/workers/sent-invitations
export const getSentInvitations = async (req, res) => {
  try {
    const employerId = req.user._id;
    
    const invitations = await Invitation.find({ 
      employer: employerId,
      status: { $in: ['pending', 'rejected'] } 
    });
    
    const populatedInvitations = await Promise.all(invitations.map(async (inv) => {
      const worker = await User.findById(inv.workerId).select('name email avatar phone');
      return {
        ...inv._doc,
        worker: worker || { name: 'Unknown Worker', _id: inv.workerId }
      };
    }));
    
    res.json(populatedInvitations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update worker location
// @route   PUT /api/workers/location
export const updateLocation = async (req, res) => {
  try {
    const { lat, lng } = req.body;
    const worker = await User.findById(req.user._id);

    if (worker) {
      worker.lastLocation = {
        lat,
        lng,
        timestamp: new Date()
      };
      worker.status = 'online';
      await worker.save();
      res.json({ message: 'Location updated' });
    } else {
      res.status(404).json({ message: 'Worker not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get worker's last known location (for employer polling)
// @route   GET /api/workers/location/:workerId
export const getWorkerLocation = async (req, res) => {
  try {
    const { workerId } = req.params;
    const employerId = req.user._id;

    const employment = await Employment.findOne({
      employer: employerId,
      worker: workerId,
      status: 'active',
      'permissions.liveTracking': 'granted'
    });

    if (!employment) {
      return res.status(403).json({ message: 'No tracking permission for this worker' });
    }

    const worker = await User.findById(workerId).select('lastLocation status');
    if (!worker) {
      return res.status(404).json({ message: 'Worker not found' });
    }

    res.json({
      lastLocation: worker.lastLocation,
      status: worker.status
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a worker invitation
// @route   DELETE /api/workers/invitation/:id
export const deleteInvitation = async (req, res) => {
  try {
    const invitation = await Invitation.findById(req.params.id);

    if (!invitation) {
      return res.status(404).json({ message: 'Invitation not found' });
    }

    // Only the employer who sent it can delete it
    if (invitation.employer.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    await invitation.deleteOne();
    res.json({ message: 'Invitation removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get invitations for a worker
// @route   GET /api/workers/invitations
export const getWorkerInvitations = async (req, res) => {
  try {
    const invitations = await Invitation.find({ 
      workerId: req.user._id.toString(),
      status: 'pending'
    }).populate('employer', 'name email phone avatar');

    res.json(invitations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Respond to an invitation
// @route   PUT /api/workers/invitation/:id/respond
export const respondToInvitation = async (req, res) => {
  try {
    const { status } = req.body; // 'accepted' or 'rejected'
    const invitation = await Invitation.findById(req.params.id);

    if (!invitation) {
      return res.status(404).json({ message: 'Invitation not found' });
    }

    if (invitation.workerId !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    invitation.status = status;
    await invitation.save();

    if (status === 'accepted') {
      // Create active employment
      await Employment.create({
        employer: invitation.employer,
        worker: req.user._id,
        permissions: {
          liveTracking: 'none',
          microphone: 'none',
          camera: 'none'
        }
      });
    }

    res.json({ message: `Invitation ${status}` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get employment details for management
// @route   GET /api/workers/employment/:id
export const getEmploymentDetails = async (req, res) => {
  try {
    let employment;
    
    if (req.user.role === 'employer') {
      // Employer looks up by worker user ID
      employment = await Employment.findOne({ 
        worker: req.params.id,
        employer: req.user._id
      }).populate('worker', 'name email avatar phone id');
    } else {
      // Worker looks up by employment record ID
      employment = await Employment.findOne({ 
        _id: req.params.id,
        worker: req.user._id
      }).populate('employer', 'name email avatar phone id');
    }

    if (!employment) {
      return res.status(404).json({ message: 'Employment record not found' });
    }

    res.json(employment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update employment details
// @route   PUT /api/workers/employment/:id
export const updateEmploymentDetails = async (req, res) => {
  try {
    const { nickname, phone, role, avatar } = req.body;
    const employment = await Employment.findOneAndUpdate(
      { worker: req.params.id, employer: req.user._id },
      { nickname, phone, role, avatar },
      { new: true }
    );

    if (!employment) {
      return res.status(404).json({ message: 'Employment record not found' });
    }

    res.json(employment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Request hardware/location permission from worker
// @route   POST /api/workers/employment/:id/request-permission
export const requestPermission = async (req, res) => {
  try {
    const { type, requestAll } = req.body;
    const fieldMap = { 'Map': 'liveTracking', 'Microphone': 'microphone', 'Camera': 'camera' };

    const employment = await Employment.findOne({ worker: req.params.id, employer: req.user._id });

    if (!employment) {
      return res.status(404).json({ message: 'Employment record not found' });
    }

    if (requestAll) {
      if (employment.permissions.liveTracking !== 'granted') employment.permissions.liveTracking = 'pending';
      if (employment.permissions.microphone !== 'granted') employment.permissions.microphone = 'pending';
      if (employment.permissions.camera !== 'granted') employment.permissions.camera = 'pending';
    } else {
      const dbField = fieldMap[type] || type;
      employment.permissions[dbField] = 'pending';
    }

    await employment.save();

    res.json({ message: requestAll ? 'All access requests sent' : 'Request sent', permissions: employment.permissions });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Employer toggles a permission directly (usually for Revoke)
// @route   PUT /api/workers/employment/:id/toggle-permission
export const togglePermission = async (req, res) => {
  try {
    const { type, granted } = req.body; // type: 'liveTracking', 'microphone', 'camera'
    const employment = await Employment.findOne({ 
      worker: req.params.id, 
      employer: req.user._id 
    });

    if (!employment) {
      return res.status(404).json({ message: 'Employment record not found' });
    }

    // If granted is false, we set to 'none'. If true, we set to 'granted' (bypass)
    employment.permissions[type] = granted ? 'granted' : 'none';
    await employment.save();

    res.json({ message: `Permission ${type} updated`, permissions: employment.permissions });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get active employers for a worker
// @route   GET /api/workers/my-employers
export const getMyEmployers = async (req, res) => {
  try {
    const employments = await Employment.find({ 
      worker: req.user._id,
      status: 'active'
    }).populate('employer', 'name email avatar phone');

    res.json(employments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Worker responds to a permission request
// @route   PUT /api/workers/employment/:id/permission
export const respondToPermission = async (req, res) => {
  try {
    const { type, granted, grantAll } = req.body;
    const employment = await Employment.findOne({ 
      _id: req.params.id, 
      worker: req.user._id 
    });

    if (!employment) {
      return res.status(404).json({ message: 'Employment record not found' });
    }

    if (grantAll && granted) {
      employment.permissions.liveTracking = 'granted';
      employment.permissions.microphone = 'granted';
      employment.permissions.camera = 'granted';
    } else {
      employment.permissions[type] = granted ? 'granted' : 'none';
    }
    
    await employment.save();

    res.json({ message: grantAll ? 'All permissions granted' : `Permission ${type} ${granted ? 'granted' : 'denied'}`, permissions: employment.permissions });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update home location for an employment
// @route   PUT /api/workers/employment/:id/home
export const updateHomeLocation = async (req, res) => {
  try {
    const { lat, lng, radius, address, notifyOnLeave } = req.body;
    const employment = await Employment.findOne({ 
      _id: req.params.id, 
      employer: req.user._id 
    });

    if (!employment) {
      return res.status(404).json({ message: 'Employment record not found' });
    }

    employment.homeLocation = { 
      lat, 
      lng, 
      radius, 
      address,
      notifyOnLeave: notifyOnLeave !== undefined ? notifyOnLeave : (employment.homeLocation?.notifyOnLeave || false)
    };
    await employment.save();

    res.json(employment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
