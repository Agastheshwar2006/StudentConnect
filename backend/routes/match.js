const express = require('express');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// In-memory matching queue
const matchingQueue = [];
const activeMatches = new Map();

// POST /api/match/random
router.post('/random', auth, async (req, res) => {
  try {
    const userId = req.userId;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    // Find online users not blocked by and not blocking this user
    const blockedIds = user.blockedUsers.map(id => id.toString());

    const availableUsers = await User.find({
      _id: { $ne: userId, $nin: user.blockedUsers },
      isBanned: false,
      blockedUsers: { $ne: userId }
    }).select('name email interests bio avatar linkedinProfile isOnline');

    if (availableUsers.length === 0) {
      return res.json({ match: null, message: 'No students available right now. Try again later!' });
    }

    // Random match
    const randomIndex = Math.floor(Math.random() * availableUsers.length);
    const matchedUser = availableUsers[randomIndex];

    // Create room ID
    const roomId = [userId, matchedUser._id.toString()].sort().join('_');

    activeMatches.set(roomId, {
      users: [userId, matchedUser._id.toString()],
      startedAt: new Date()
    });

    res.json({
      match: {
        user: matchedUser,
        roomId
      }
    });
  } catch (error) {
    console.error('Match error:', error);
    res.status(500).json({ error: 'Server error during matching.' });
  }
});

// POST /api/match/interest
router.post('/interest', auth, async (req, res) => {
  try {
    const userId = req.userId;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const userInterests = user.interests || [];

    const availableUsers = await User.find({
      _id: { $ne: userId, $nin: user.blockedUsers },
      isBanned: false,
      blockedUsers: { $ne: userId }
    }).select('name email interests bio avatar linkedinProfile isOnline');

    if (availableUsers.length === 0) {
      return res.json({ match: null, message: 'No students available right now.' });
    }

    // Score users by matching interests
    const scored = availableUsers.map(u => {
      const commonInterests = (u.interests || []).filter(i => userInterests.includes(i));
      return { user: u, score: commonInterests.length, commonInterests };
    });

    // Sort by score descending
    scored.sort((a, b) => b.score - a.score);

    // Pick from top matches (with some randomness)
    const topMatches = scored.filter(s => s.score > 0);
    let matchedUser;

    if (topMatches.length > 0) {
      const index = Math.floor(Math.random() * Math.min(3, topMatches.length));
      matchedUser = topMatches[index];
    } else {
      const randomIndex = Math.floor(Math.random() * scored.length);
      matchedUser = scored[randomIndex];
    }

    const roomId = [userId, matchedUser.user._id.toString()].sort().join('_');

    activeMatches.set(roomId, {
      users: [userId, matchedUser.user._id.toString()],
      startedAt: new Date()
    });

    res.json({
      match: {
        user: matchedUser.user,
        roomId,
        commonInterests: matchedUser.commonInterests || []
      }
    });
  } catch (error) {
    console.error('Interest match error:', error);
    res.status(500).json({ error: 'Server error during matching.' });
  }
});

// POST /api/match/next
router.post('/next', auth, async (req, res) => {
  try {
    const { currentMatchId, type } = req.body;

    // Remove current match
    if (currentMatchId) {
      activeMatches.delete(currentMatchId);
    }

    // Redirect to appropriate match type
    if (type === 'interest') {
      // Forward to interest-based matching
      const userId = req.userId;
      const user = await User.findById(userId);
      const userInterests = user.interests || [];

      const availableUsers = await User.find({
        _id: { $ne: userId, $nin: user.blockedUsers },
        isBanned: false,
        blockedUsers: { $ne: userId }
      }).select('name email interests bio avatar linkedinProfile isOnline');

      if (availableUsers.length === 0) {
        return res.json({ match: null, message: 'No more students available.' });
      }

      const scored = availableUsers.map(u => ({
        user: u,
        score: (u.interests || []).filter(i => userInterests.includes(i)).length,
        commonInterests: (u.interests || []).filter(i => userInterests.includes(i))
      }));

      scored.sort((a, b) => b.score - a.score);
      const randomIndex = Math.floor(Math.random() * Math.min(5, scored.length));
      const matchedUser = scored[randomIndex];

      const roomId = [userId, matchedUser.user._id.toString()].sort().join('_');

      return res.json({
        match: {
          user: matchedUser.user,
          roomId,
          commonInterests: matchedUser.commonInterests
        }
      });
    }

    // Default: random match
    const userId = req.userId;
    const user = await User.findById(userId);

    const availableUsers = await User.find({
      _id: { $ne: userId, $nin: user.blockedUsers },
      isBanned: false,
      blockedUsers: { $ne: userId }
    }).select('name email interests bio avatar linkedinProfile isOnline');

    if (availableUsers.length === 0) {
      return res.json({ match: null, message: 'No more students available.' });
    }

    const randomIndex = Math.floor(Math.random() * availableUsers.length);
    const matchedUser = availableUsers[randomIndex];
    const roomId = [userId, matchedUser._id.toString()].sort().join('_');

    res.json({
      match: {
        user: matchedUser,
        roomId
      }
    });
  } catch (error) {
    console.error('Next match error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

// POST /api/match/report
router.post('/report', auth, async (req, res) => {
  try {
    const { userId: reportedUserId, reason } = req.body;

    if (!reportedUserId || !reason) {
      return res.status(400).json({ error: 'User ID and reason are required.' });
    }

    const reportedUser = await User.findById(reportedUserId);
    if (!reportedUser) {
      return res.status(404).json({ error: 'User not found.' });
    }

    // Add report
    reportedUser.reportedBy.push({
      user: req.userId,
      reason,
      date: new Date()
    });
    reportedUser.reportCount += 1;

    // Auto-ban if too many reports
    if (reportedUser.reportCount >= 5) {
      reportedUser.isBanned = true;
    }

    await reportedUser.save();

    res.json({ message: 'User reported successfully.' });
  } catch (error) {
    console.error('Report error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

// POST /api/match/block
router.post('/block', auth, async (req, res) => {
  try {
    const { userId: blockedUserId } = req.body;

    if (!blockedUserId) {
      return res.status(400).json({ error: 'User ID is required.' });
    }

    await User.findByIdAndUpdate(req.userId, {
      $addToSet: { blockedUsers: blockedUserId }
    });

    res.json({ message: 'User blocked successfully.' });
  } catch (error) {
    console.error('Block error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

module.exports = router;
