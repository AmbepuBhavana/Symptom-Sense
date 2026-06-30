const mongoose = require('mongoose');

const UserReportSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  symptoms: {
    type: String,
    required: true
  },
  language: {
    type: String,
    default: 'English'
  },
  patientContext: {
    age: { type: Number },
    gender: { type: String }
  },
  aiResult: {
    possibleConditions: [{
      name: { type: String },
      likelihood: { type: String },
      description: { type: String }
    }],
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'emergency']
    },
    precautions: [{ type: String }],
    seekDoctorIf: [{ type: String }],
    homeRemedies: [{ type: String }],
    disclaimer: { type: String }
  },
  usedFallback: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('UserReport', UserReportSchema);
