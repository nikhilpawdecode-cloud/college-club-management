const { body, validationResult } = require('express-validator');

// Club validation rules
const validateClub = [
  body('name').notEmpty().withMessage('Club name is required')
    .isLength({ min: 3, max: 100 }).withMessage('Club name must be between 3 and 100 characters'),
  body('description').notEmpty().withMessage('Description is required')
    .isLength({ min: 10, max: 1000 }).withMessage('Description must be between 10 and 1000 characters'),
  body('category').isIn(['Technical', 'Cultural', 'Sports', 'Academic', 'Other'])
    .withMessage('Invalid category'),
  body('facultyCoordinator').optional().isMongoId().withMessage('Invalid faculty coordinator ID'),
  body('studentHead').optional().isMongoId().withMessage('Invalid student head ID')
];

// Event validation rules
const validateEvent = [
  body('title').notEmpty().withMessage('Event title is required')
    .isLength({ min: 3, max: 200 }).withMessage('Title must be between 3 and 200 characters'),
  body('description').notEmpty().withMessage('Description is required')
    .isLength({ min: 10, max: 2000 }).withMessage('Description must be between 10 and 2000 characters'),
  body('club').isMongoId().withMessage('Invalid club ID'),
  body('date').isISO8601().withMessage('Invalid date format')
    .custom(value => {
      if (new Date(value) < new Date()) {
        throw new Error('Event date cannot be in the past');
      }
      return true;
    }),
  body('time').matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9] (AM|PM)$/i)
    .withMessage('Invalid time format (use HH:MM AM/PM)'),
  body('venue').notEmpty().withMessage('Venue is required'),
  body('maxParticipants').optional().isInt({ min: 1 }).withMessage('Max participants must be a positive number')
];

// User profile validation
const validateProfile = [
  body('name').optional().isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
  body('department').optional().isLength({ max: 100 }).withMessage('Department name too long'),
  body('year').optional().isInt({ min: 1, max: 5 }).withMessage('Year must be between 1 and 5'),
  body('profilePicture').optional().isURL().withMessage('Invalid profile picture URL')
];

// Check validation results
const checkValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  next();
};

module.exports = {
  validateClub,
  validateEvent,
  validateProfile,
  checkValidation
};