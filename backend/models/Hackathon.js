const mongoose = require('mongoose');

const hackathonSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: 200
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    maxlength: 5000
  },
  organizer: {
    type: String,
    required: [true, 'Organizer name is required'],
    trim: true
  },
  organizerType: {
    type: String,
    enum: ['company', 'college', 'community', 'other'],
    required: true
  },
  location: {
    city: { type: String, required: true },
    state: { type: String, default: '' },
    country: { type: String, required: true },
    venue: { type: String, default: '' },
    isOnline: { type: Boolean, default: false }
  },
  startDate: {
    type: Date,
    required: [true, 'Start date is required']
  },
  endDate: {
    type: Date,
    required: [true, 'End date is required']
  },
  registrationDeadline: {
    type: Date,
    required: true
  },
  maxParticipants: {
    type: Number,
    default: 0
  },
  prizePool: {
    type: String,
    default: ''
  },
  tags: [{
    type: String,
    trim: true
  }],
  website: {
    type: String,
    default: ''
  },
  imageUrl: {
    type: String,
    default: ''
  },
  registeredUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  postedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

hackathonSchema.index({ 'location.city': 1 });
hackathonSchema.index({ startDate: 1 });
hackathonSchema.index({ tags: 1 });

module.exports = mongoose.model('Hackathon', hackathonSchema);
