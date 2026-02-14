const Club = require('../models/Club');
const Membership = require('../models/Membership');
const Notification = require('../models/Notification');

// @desc    Get all clubs
// @route   GET /api/clubs
// @access  Public
exports.getClubs = async (req, res) => {
  try {
    const { search, category } = req.query;
    let query = {};

    // Search by name
    if (search) {
      query.name = { $regex: search, $options: 'i' };
    }

    // Filter by category
    if (category) {
      query.category = category;
    }

    const clubs = await Club.find(query)
      .populate('facultyCoordinator', 'name email')
      .populate('studentHead', 'name email');

    res.status(200).json({
      success: true,
      count: clubs.length,
      clubs,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// @desc    Get single club
// @route   GET /api/clubs/:id
// @access  Public
exports.getClub = async (req, res) => {
  try {
    const club = await Club.findById(req.params.id)
      .populate('facultyCoordinator', 'name email')
      .populate('studentHead', 'name email');

    if (!club) {
      return res.status(404).json({
        success: false,
        message: 'Club not found',
      });
    }

    // Get members count
    const membersCount = await Membership.countDocuments({
      club: club._id,
      status: 'approved',
    });

    res.status(200).json({
      success: true,
      club,
      membersCount,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// @desc    Create club
// @route   POST /api/clubs
// @access  Private/Admin
exports.createClub = async (req, res) => {
  try {
    const club = await Club.create(req.body);

    // Create notification for all users about new club
    const users = await User.find({ role: 'student' });
    const notifications = users.map(user => ({
      user: user._id,
      title: 'New Club Created',
      message: `New club "${club.name}" has been created. Join now!`,
      type: 'general',
    }));

    await Notification.insertMany(notifications);

    res.status(201).json({
      success: true,
      club,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// @desc    Update club
// @route   PUT /api/clubs/:id
// @access  Private/Admin
exports.updateClub = async (req, res) => {
  try {
    let club = await Club.findById(req.params.id);

    if (!club) {
      return res.status(404).json({
        success: false,
        message: 'Club not found',
      });
    }

    club = await Club.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      success: true,
      club,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// @desc    Delete club
// @route   DELETE /api/clubs/:id
// @access  Private/Admin
exports.deleteClub = async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);

    if (!club) {
      return res.status(404).json({
        success: false,
        message: 'Club not found',
      });
    }

    await club.deleteOne();
    
    // Delete all memberships for this club
    await Membership.deleteMany({ club: club._id });

    res.status(200).json({
      success: true,
      message: 'Club deleted successfully',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// @desc    Request to join club
// @route   POST /api/clubs/:id/join
// @access  Private
exports.requestJoinClub = async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);

    if (!club) {
      return res.status(404).json({
        success: false,
        message: 'Club not found',
      });
    }

    // Check if already requested
    const existingRequest = await Membership.findOne({
      user: req.user.id,
      club: club._id,
    });

    if (existingRequest) {
      return res.status(400).json({
        success: false,
        message: 'You have already requested to join this club',
      });
    }

    // Create membership request
    const membership = await Membership.create({
      user: req.user.id,
      club: club._id,
      status: 'pending',
    });

    // Notify club head/admin about new request
    await Notification.create({
      user: club.studentHead,
      title: 'New Membership Request',
      message: `${req.user.name} has requested to join ${club.name}`,
      type: 'membership_update',
    });

    res.status(201).json({
      success: true,
      membership,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// @desc    Get club members
// @route   GET /api/clubs/:id/members
// @access  Private
exports.getClubMembers = async (req, res) => {
  try {
    const members = await Membership.find({
      club: req.params.id,
      status: 'approved',
    }).populate('user', 'name email studentId department year profilePicture');

    res.status(200).json({
      success: true,
      count: members.length,
      members,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// @desc    Approve/Reject membership request
// @route   PUT /api/clubs/:clubId/members/:membershipId
// @access  Private/Admin/ClubHead
exports.handleMembershipRequest = async (req, res) => {
  try {
    const { status } = req.body;

    const membership = await Membership.findById(req.params.membershipId)
      .populate('user')
      .populate('club');

    if (!membership) {
      return res.status(404).json({
        success: false,
        message: 'Membership request not found',
      });
    }

    membership.status = status;
    await membership.save();

    // Notify student about decision
    await Notification.create({
      user: membership.user._id,
      title: `Membership ${status === 'approved' ? 'Approved' : 'Rejected'}`,
      message: `Your request to join ${membership.club.name} has been ${status}`,
      type: 'club_approval',
    });

    res.status(200).json({
      success: true,
      membership,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};