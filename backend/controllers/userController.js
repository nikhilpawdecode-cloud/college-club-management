const User = require('../models/User');
const Membership = require('../models/Membership');
const EventRegistration = require('../models/EventRegistration');
const Notification = require('../models/Notification');
const Club = require('../models/Club');
const Event = require('../models/Event');

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
exports.getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    
    // Get additional stats
    const joinedClubsCount = await Membership.countDocuments({
      user: user._id,
      status: 'approved'
    });

    const registeredEventsCount = await EventRegistration.countDocuments({
      user: user._id
    });

    const pendingRequestsCount = await Membership.countDocuments({
      user: user._id,
      status: 'pending'
    });

    res.status(200).json({
      success: true,
      user: {
        ...user.toObject(),
        stats: {
          joinedClubs: joinedClubsCount,
          registeredEvents: registeredEventsCount,
          pendingRequests: pendingRequestsCount
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
exports.updateProfile = async (req, res) => {
  try {
    const { name, department, year, profilePicture } = req.body;
    
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { name, department, year, profilePicture },
      { new: true, runValidators: true }
    ).select('-password');

    res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get user notifications
// @route   GET /api/users/notifications
// @access  Private
exports.getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(50);

    res.status(200).json({
      success: true,
      count: notifications.length,
      notifications
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Mark notification as read
// @route   PUT /api/users/notifications/:id
// @access  Private
exports.markNotificationRead = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    // Check ownership
    if (notification.user.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access this notification'
      });
    }

    notification.read = true;
    await notification.save();

    res.status(200).json({
      success: true,
      notification
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get user's joined clubs
// @route   GET /api/users/joined-clubs
// @access  Private
exports.getJoinedClubs = async (req, res) => {
  try {
    const memberships = await Membership.find({
      user: req.user.id,
      status: 'approved'
    }).populate('club');

    const clubs = memberships.map(m => m.club);

    res.status(200).json({
      success: true,
      count: clubs.length,
      clubs
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get user's registered events
// @route   GET /api/users/registered-events
// @access  Private
exports.getRegisteredEvents = async (req, res) => {
  try {
    const registrations = await EventRegistration.find({ user: req.user.id })
      .populate({
        path: 'event',
        populate: {
          path: 'club',
          select: 'name logo'
        }
      })
      .sort({ 'event.date': 1 });

    const events = registrations.map(r => r.event);

    res.status(200).json({
      success: true,
      count: events.length,
      events
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get admin statistics
// @route   GET /api/users/admin/stats
// @access  Private/Admin
exports.getAdminStats = async (req, res) => {
  try {
    const totalClubs = await Club.countDocuments();
    const totalMembers = await Membership.countDocuments({ status: 'approved' });
    const totalEvents = await Event.countDocuments();
    const pendingRequests = await Membership.countDocuments({ status: 'pending' });
    const totalUsers = await User.countDocuments({ role: 'student' });

    res.status(200).json({
      success: true,
      totalClubs,
      totalMembers,
      totalEvents,
      pendingRequests,
      totalUsers
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get student dashboard data
// @route   GET /api/users/student/dashboard
// @access  Private/Student
exports.getStudentDashboard = async (req, res) => {
  try {
    // Get joined clubs
    const joinedClubs = await Membership.find({
      user: req.user.id,
      status: 'approved'
    }).populate('club');

    // Get upcoming events from joined clubs
    const clubIds = joinedClubs.map(m => m.club._id);
    
    const upcomingEvents = await Event.find({
      club: { $in: clubIds },
      date: { $gte: new Date() }
    })
      .populate('club', 'name logo')
      .sort({ date: 1 })
      .limit(5);

    // Get pending requests
    const pendingRequests = await Membership.find({
      user: req.user.id,
      status: 'pending'
    }).populate('club', 'name');

    // Get registered events
    const registeredEvents = await EventRegistration.find({ user: req.user.id })
      .populate({
        path: 'event',
        populate: {
          path: 'club',
          select: 'name'
        }
      });

    res.status(200).json({
      success: true,
      joinedClubs: {
        count: joinedClubs.length,
        clubs: joinedClubs.map(m => m.club)
      },
      upcomingEvents: {
        count: upcomingEvents.length,
        events: upcomingEvents
      },
      pendingRequests: {
        count: pendingRequests.length,
        requests: pendingRequests
      },
      registeredEvents: {
        count: registeredEvents.length,
        events: registeredEvents.map(r => r.event)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get pending membership requests (for admin/club head)
// @route   GET /api/users/pending-membership-requests
// @access  Private/Admin/ClubHead
exports.getPendingMembershipRequests = async (req, res) => {
  try {
    let query = { status: 'pending' };

    // If club head, only show requests for their club
    if (req.user.role === 'club_head') {
      const club = await Club.findOne({ studentHead: req.user.id });
      if (club) {
        query.club = club._id;
      } else {
        return res.status(200).json({
          success: true,
          count: 0,
          requests: []
        });
      }
    }

    const requests = await Membership.find(query)
      .populate('user', 'name email studentId department year')
      .populate('club', 'name category')
      .sort({ joinedDate: -1 });

    res.status(200).json({
      success: true,
      count: requests.length,
      requests
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get faculty and student heads for dropdown
// @route   GET /api/users/faculty-and-heads
// @access  Private/Admin
exports.getFacultyAndHeads = async (req, res) => {
  try {
    const faculty = await User.find({ role: 'club_head' }).select('name email');
    const students = await User.find({ role: 'student' }).select('name email studentId');

    res.status(200).json({
      success: true,
      faculty,
      students
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Handle membership request (approve/reject)
// @route   PUT /api/users/membership-request/:id
// @access  Private/Admin/ClubHead
exports.handleMembershipRequest = async (req, res) => {
  try {
    const { status } = req.body;
    
    const membership = await Membership.findById(req.params.id)
      .populate('user')
      .populate('club');

    if (!membership) {
      return res.status(404).json({
        success: false,
        message: 'Membership request not found'
      });
    }

    // Check permission
    if (req.user.role === 'club_head') {
      const club = await Club.findOne({ studentHead: req.user.id });
      if (!club || club._id.toString() !== membership.club._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'You can only handle requests for your own club'
        });
      }
    }

    membership.status = status;
    await membership.save();

    // Create notification for the student
    await Notification.create({
      user: membership.user._id,
      title: `Membership ${status === 'approved' ? 'Approved' : 'Rejected'}`,
      message: `Your request to join ${membership.club.name} has been ${status}`,
      type: 'club_approval'
    });

    res.status(200).json({
      success: true,
      membership
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};