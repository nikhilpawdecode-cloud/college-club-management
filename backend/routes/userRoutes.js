const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  getUserProfile,
  updateProfile,
  getNotifications,
  markNotificationRead,
  getJoinedClubs,
  getRegisteredEvents,
  getAdminStats,
  getStudentDashboard,
  getPendingMembershipRequests,
  getFacultyAndHeads,
  handleMembershipRequest
} = require('../controllers/userController');

router.use(protect);

router.route('/profile')
  .get(getUserProfile)
  .put(updateProfile);

router.route('/notifications')
  .get(getNotifications);

router.route('/notifications/:id')
  .put(markNotificationRead);

router.route('/joined-clubs')
  .get(getJoinedClubs);

router.route('/registered-events')
  .get(getRegisteredEvents);

router.route('/admin/stats')
  .get(authorize('admin'), getAdminStats);

router.route('/student/dashboard')
  .get(authorize('student'), getStudentDashboard);

router.route('/pending-membership-requests')
  .get(authorize('admin', 'club_head'), getPendingMembershipRequests);

router.route('/faculty-and-heads')
  .get(authorize('admin'), getFacultyAndHeads);

router.route('/membership-request/:id')
  .put(authorize('admin', 'club_head'), handleMembershipRequest);

module.exports = router;
