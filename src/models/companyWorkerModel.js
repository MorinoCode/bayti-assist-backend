import mongoose from 'mongoose';

const companyWorkerSchema = new mongoose.Schema({
  company: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  role: {
    type: String,
    required: true // e.g., Maid, Driver, Chef, Nanny
  },
  gender: {
    type: String,
    enum: ['male', 'female'],
    required: true
  },
  nationality: {
    type: String,
    required: true
  },
  experience: {
    type: Number,
    default: 0
  },
  age: {
    type: Number
  },
  salary: {
    type: Number
  },
  avatar: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['available', 'rented'],
    default: 'available'
  }
}, {
  timestamps: true,
  collection: 'companyWorkers'
});

const CompanyWorker = mongoose.model('CompanyWorker', companyWorkerSchema);

export default CompanyWorker;
