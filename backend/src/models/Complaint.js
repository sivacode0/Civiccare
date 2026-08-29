const mongoose = require('mongoose');

const timelineSchema = new mongoose.Schema({
  stage: { type: String, required: true },
  time: { type: String, required: true },
  done: { type: Boolean, default: false }
}, { _id: false });

const updateSchema = new mongoose.Schema({
  time: { type: String, required: true },
  message: { type: String, required: true }
}, { _id: false });

const complaintSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true }, // e.g. CIV001
  userId: { type: String, default: null }, // Optional for anonymous
  name: { type: String, required: true },
  phone: { type: String, default: '' },
  email: { type: String, default: '' },
  category: { type: String, required: true },
  title: { type: String, default: '' },
  description: { type: String, required: true },
  location: { type: String, required: true },
  latitude: { type: Number },
  longitude: { type: Number },
  status: { type: String, default: 'Submitted' },
  priority: { type: String, default: 'Medium' },
  department: { type: String, default: 'General' },
  assignedOfficer: { type: String, default: null },
  images: [{ type: String }],
  imageUri: { type: String, default: '' },
  video: { type: String },
  estimatedResolution: { type: String },
  timeline: [timelineSchema],
  updates: [updateSchema]
}, { timestamps: true });

module.exports = mongoose.model('Complaint', complaintSchema);
