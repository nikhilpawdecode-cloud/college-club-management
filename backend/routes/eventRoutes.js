const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  getEvents,
  getEvent,
  createEvent,
  updateEvent,
  deleteEvent,
  registerForEvent,
  getEventRegistrations
} = require('../controllers/eventController');

router.route('/')
  .get(getEvents)
  .post(protect, authorize('admin', 'club_head'), createEvent);

router.route('/:id')
  .get(getEvent)
  .put(protect, authorize('admin', 'club_head'), updateEvent)
  .delete(protect, authorize('admin', 'club_head'), deleteEvent);

router.route('/:id/register')
  .post(protect, registerForEvent);

router.route('/:id/registrations')
  .get(protect, authorize('admin', 'club_head'), getEventRegistrations);

module.exports = router;
