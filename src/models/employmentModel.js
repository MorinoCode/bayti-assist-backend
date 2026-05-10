import mongoose from 'mongoose';

const employmentSchema = new mongoose.Schema({
  employer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  worker: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  nickname: { type: String },
  phone: { type: String },
  role: { 
    type: String, 
    enum: ['Housemaid', 'Nanny', 'Caretaker', 'Driver', 'Cook', 'Gardener', 'Security', 'Laundry Staff', 'Personal Assistant', 'Nurse'],
    default: 'Housemaid'
  },
  avatar: { type: String },
  permissions: {
    liveTracking: { type: String, enum: ['none', 'pending', 'granted'], default: 'none' },
    microphone: { type: String, enum: ['none', 'pending', 'granted'], default: 'none' },
    camera: { type: String, enum: ['none', 'pending', 'granted'], default: 'none' }
  },
  homeLocation: {
    lat: { type: Number },
    lng: { type: Number },
    radius: { type: Number, default: 200 },
    address: { type: String },
    notifyOnLeave: { type: Boolean, default: false }
  },
  status: {
    type: String,
    enum: ['active', 'terminated'],
    default: 'active'
  }
}, {
  timestamps: true,
  collection: 'employments'
});

// Ensure unique active employment between employer and worker
employmentSchema.index({ employer: 1, worker: 1, status: 1 }, { unique: true });

const Employment = mongoose.model('Employment', employmentSchema);

export default Employment;
