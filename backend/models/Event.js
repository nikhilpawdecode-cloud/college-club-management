const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please provide event title'],
    trim: true,
  },
  description: {
    type: String,
    required: [true, 'Please provide event description'],
  },
  club: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Club',
    required: true,
  },
  date: {
    type: Date,
    required: [true, 'Please provide event date'],
  },
  time: {
    type: String,
    required: [true, 'Please provide event time'],
  },
  venue: {
    type: String,
    required: [true, 'Please provide venue'],
  },
  poster: {
    type: String,
    default: 'default-event.jpg',
  },
  maxParticipants: Number,
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Event', eventSchema);