const mongoose = require('mongoose');

const clubSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide club name'],
    unique: true,
    trim: true,
  },
  description: {
    type: String,
    required: [true, 'Please provide club description'],
  },
  logo: {
    type: String,
    default: 'default-club-logo.png',
  },
  facultyCoordinator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  studentHead: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  category: {
    type: String,
    enum: ['Technical', 'Cultural', 'Sports', 'Academic', 'Other'],
    default: 'Other',
  },
  establishedDate: Date,
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Club', clubSchema);