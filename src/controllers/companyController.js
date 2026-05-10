import CompanyWorker from '../models/companyWorkerModel.js';
import User from '../models/userModel.js';

// @desc    Get all companies
// @route   GET /api/companies
// @access  Public
export const getCompanies = async (req, res) => {
  try {
    const companies = await User.find({ role: 'company' }).select('-password');
    res.json(companies);
  } catch {
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get company workers
// @route   GET /api/companies/:id/workers
// @access  Public
export const getCompanyWorkers = async (req, res) => {
  try {
    const workers = await CompanyWorker.find({ company: req.params.id }).sort('-createdAt');
    res.json(workers);
  } catch {
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Add a worker to company
// @route   POST /api/companies/workers
// @access  Private (Company only)
export const addWorker = async (req, res) => {
  try {
    if (req.user.role !== 'company') {
      return res.status(403).json({ message: 'Not authorized as a company' });
    }

    const worker = new CompanyWorker({
      ...req.body,
      company: req.user._id
    });

    const savedWorker = await worker.save();
    res.status(201).json(savedWorker);
  } catch (error) {
    res.status(400).json({ message: 'Error adding worker', error: error.message });
  }
};

// @desc    Update a worker
// @route   PUT /api/companies/workers/:id
// @access  Private (Company only)
export const updateWorker = async (req, res) => {
  try {
    if (req.user.role !== 'company') {
      return res.status(403).json({ message: 'Not authorized as a company' });
    }

    const worker = await CompanyWorker.findById(req.params.id);

    if (!worker) {
      return res.status(404).json({ message: 'Worker not found' });
    }

    if (worker.company.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized to update this worker' });
    }

    const updatedWorker = await CompanyWorker.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    res.json(updatedWorker);
  } catch {
    res.status(400).json({ message: 'Error updating worker' });
  }
};

// @desc    Delete a worker
// @route   DELETE /api/companies/workers/:id
// @access  Private (Company only)
export const deleteWorker = async (req, res) => {
  try {
    if (req.user.role !== 'company') {
      return res.status(403).json({ message: 'Not authorized as a company' });
    }

    const worker = await CompanyWorker.findById(req.params.id);

    if (!worker) {
      return res.status(404).json({ message: 'Worker not found' });
    }

    if (worker.company.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized to delete this worker' });
    }

    await CompanyWorker.findByIdAndDelete(req.params.id);
    res.json({ message: 'Worker removed' });
  } catch {
    res.status(400).json({ message: 'Error deleting worker' });
  }
};
