const express = require('express');
const Hackathon = require('../models/Hackathon');
const auth = require('../middleware/auth');

const router = express.Router();

// GET /api/hackathons - List all hackathons with filters
router.get('/', async (req, res) => {
  try {
    const { city, country, online, tag, search, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (city) filter['location.city'] = new RegExp(city, 'i');
    if (country) filter['location.country'] = new RegExp(country, 'i');
    if (online === 'true') filter['location.isOnline'] = true;
    if (online === 'false') filter['location.isOnline'] = false;
    if (tag) filter.tags = { $in: [tag] };
    if (search) {
      filter.$or = [
        { title: new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') },
        { organizer: new RegExp(search, 'i') }
      ];
    }

    // Only show upcoming hackathons by default
    filter.endDate = { $gte: new Date() };

    const total = await Hackathon.countDocuments(filter);
    const hackathons = await Hackathon.find(filter)
      .sort({ startDate: 1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({
      hackathons,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('Get hackathons error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

// GET /api/hackathons/:id
router.get('/:id', async (req, res) => {
  try {
    const hackathon = await Hackathon.findById(req.params.id);
    if (!hackathon) {
      return res.status(404).json({ error: 'Hackathon not found.' });
    }
    res.json({ hackathon });
  } catch (error) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// POST /api/hackathons - Create a hackathon
router.post('/', auth, async (req, res) => {
  try {
    const hackathon = new Hackathon({
      ...req.body,
      postedBy: req.userId
    });

    await hackathon.save();
    res.status(201).json({ hackathon });
  } catch (error) {
    console.error('Create hackathon error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

// POST /api/hackathons/:id/register
router.post('/:id/register', auth, async (req, res) => {
  try {
    const hackathon = await Hackathon.findById(req.params.id);
    if (!hackathon) {
      return res.status(404).json({ error: 'Hackathon not found.' });
    }

    if (hackathon.registeredUsers.includes(req.userId)) {
      return res.status(400).json({ error: 'Already registered.' });
    }

    if (hackathon.maxParticipants > 0 && hackathon.registeredUsers.length >= hackathon.maxParticipants) {
      return res.status(400).json({ error: 'Registration is full.' });
    }

    hackathon.registeredUsers.push(req.userId);
    await hackathon.save();

    res.json({ message: 'Registered successfully!', hackathon });
  } catch (error) {
    res.status(500).json({ error: 'Server error.' });
  }
});

module.exports = router;
