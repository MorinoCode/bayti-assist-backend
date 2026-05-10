import mongoose from 'mongoose';

const invitationSchema = new mongoose.Schema({
  employer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  workerId: {
    type: String, // The human-readable ID or MongoDB ID? The user said "Worker ID".
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected'],
    default: 'pending'
  }
}, {
  timestamps: true,
  collection: 'invitations'
});

const Invitation = mongoose.model('Invitation', invitationSchema);

export default Invitation;
