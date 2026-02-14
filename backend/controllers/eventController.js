const Event = require('../models/Event');
const EventRegistration = require('../models/EventRegistration');
const Notification = require('../models/Notification');
const Club = require('../models/Club');
const User = require('../models/User');

// @desc    Get all events
// @route   GET /api/events
// @access  Public
exports.getEvents = async (req, res) => {
  try {
    const { club, date, upcoming, limit } = req.query;
    let query = {};

    // Filter by club
    if (club) {
      query.club = club;
    }

    // Filter by date
    if (date) {
      const searchDate = new Date(date);
      const nextDay = new Date(searchDate);
      nextDay.setDate(nextDay.getDate() + 1);
      
      query.date = {
        $gte: searchDate,
        $lt: nextDay
      };
    }

    // Show only upcoming events
    if (upcoming === 'true') {
      query.date = { $gte: new Date() };
    }

    let eventsQuery = Event.find(query)
      .populate('club', 'name logo')
      .populate('createdBy', 'name')
      .sort({ date: 1 });

    // Apply limit if provided
    if (limit) {
      eventsQuery = eventsQuery.limit(parseInt(limit));
    }

    const events = await eventsQuery;

    // Get registration counts for each event
    const eventsWithCounts = await Promise.all(
      events.map(async (event) => {
        const registrationsCount = await EventRegistration.countDocuments({
          event: event._id
        });
        return {
          ...event.toObject(),
          registrationsCount
        };
      })
    );

    res.status(200).json({
      success: true,
      count: events.length,
      events: eventsWithCounts
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get single event
// @route   GET /api/events/:id
// @access  Public
exports.getEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('club', 'name logo description')
      .populate('createdBy', 'name email');

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    const registrationsCount = await EventRegistration.countDocuments({
      event: event._id
    });

    res.status(200).json({
      success: true,
      event: {
        ...event.toObject(),
        registrationsCount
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

// @desc    Create event
// @route   POST /api/events
// @access  Private/Admin/ClubHead
exports.createEvent = async (req, res) => {
  try {
    req.body.createdBy = req.user.id;

    // If user is club_head, ensure they're creating event for their club
    if (req.user.role === 'club_head') {
      const club = await Club.findOne({ studentHead: req.user.id });
      if (!club || club._id.toString() !== req.body.club) {
        return res.status(403).json({
          success: false,
          message: 'You can only create events for your own club'
        });
      }
    }

    const event = await Event.create(req.body);

    // Get club members to notify them
    const members = await Membership.find({
      club: event.club,
      status: 'approved'
    }).populate('user');

    // Create notifications for all club members
    const notifications = members.map(member => ({
      user: member.user._id,
      title: 'New Event Created',
      message: `New event "${event.title}" has been created in your club`,
      type: 'event_created'
    }));

    await Notification.insertMany(notifications);

    res.status(201).json({
      success: true,
      event
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Update event
// @route   PUT /api/events/:id
// @access  Private/Admin/ClubHead
exports.updateEvent = async (req, res) => {
  try {
    let event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    // Check permission
    if (req.user.role !== 'admin') {
      const club = await Club.findOne({ studentHead: req.user.id });
      if (!club || club._id.toString() !== event.club.toString()) {
        return res.status(403).json({
          success: false,
          message: 'You can only update events from your own club'
        });
      }
    }

    event = await Event.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.status(200).json({
      success: true,
      event
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Delete event
// @route   DELETE /api/events/:id
// @access  Private/Admin/ClubHead
exports.deleteEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    // Check permission
    if (req.user.role !== 'admin') {
      const club = await Club.findOne({ studentHead: req.user.id });
      if (!club || club._id.toString() !== event.club.toString()) {
        return res.status(403).json({
          success: false,
          message: 'You can only delete events from your own club'
        });
      }
    }

    // Delete all registrations for this event
    await EventRegistration.deleteMany({ event: event._id });
    
    // Delete the event
    await event.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Event deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Register for event
// @route   POST /api/events/:id/register
// @access  Private
exports.registerForEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    // Check if event date has passed
    if (new Date(event.date) < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot register for past events'
      });
    }

    // Check if already registered
    const existingRegistration = await EventRegistration.findOne({
      user: req.user.id,
      event: event._id
    });

    if (existingRegistration) {
      return res.status(400).json({
        success: false,
        message: 'You are already registered for this event'
      });
    }

    // Check max participants limit
    if (event.maxParticipants) {
      const registrationsCount = await EventRegistration.countDocuments({
        event: event._id
      });

      if (registrationsCount >= event.maxParticipants) {
        return res.status(400).json({
          success: false,
          message: 'Event registration is full'
        });
      }
    }

    // Create registration
    const registration = await EventRegistration.create({
      user: req.user.id,
      event: event._id
    });

    res.status(201).json({
      success: true,
      registration
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get event registrations
// @route   GET /api/events/:id/registrations
// @access  Private/Admin/ClubHead
exports.getEventRegistrations = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    // Check permission
    if (req.user.role !== 'admin') {
      const club = await Club.findOne({ studentHead: req.user.id });
      if (!club || club._id.toString() !== event.club.toString()) {
        return res.status(403).json({
          success: false,
          message: 'You can only view registrations for your own club events'
        });
      }
    }

    const registrations = await EventRegistration.find({ event: event._id })
      .populate('user', 'name email studentId department year profilePicture');

    res.status(200).json({
      success: true,
      count: registrations.length,
      registrations
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};