const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  getClubs,
  getClub,
  createClub,
  updateClub,
  deleteClub,
  requestJoinClub,
  getClubMembers,
  handleMembershipRequest
} = require('../controllers/clubController');

router.route('/')
  .get(getClubs)
  .post(protect, authorize('admin'), createClub);

router.route('/:id')
  .get(getClub)
  .put(protect, authorize('admin'), updateClub)
  .delete(protect, authorize('admin'), deleteClub);

router.route('/:id/join')
  .post(protect, requestJoinClub);

router.route('/:id/members')
  .get(protect, getClubMembers);

router.route('/:clubId/members/:membershipId')
  .put(protect, authorize('admin', 'club_head'), handleMembershipRequest);

module.exports = router;
