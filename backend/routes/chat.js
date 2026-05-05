const express = require('express');
const Message = require('../models/Message');
const auth = require('../middleware/auth');
const { filterProfanity } = require('../middleware/profanityFilter');

const router = express.Router();

// GET /api/chat/:roomId - Get messages for a room
router.get('/:roomId', auth, async (req, res) => {
  try {
    const { roomId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    const messages = await Message.find({ roomId })
      .sort({ createdAt: 1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('sender', 'name avatar')
      .populate('receiver', 'name avatar');

    res.json({ messages });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

// POST /api/chat/send
router.post('/send', auth, async (req, res) => {
  try {
    const { content, receiverId, roomId } = req.body;

    if (!content || !receiverId || !roomId) {
      return res.status(400).json({ error: 'Content, receiver, and room ID are required.' });
    }

    // Apply profanity filter
    const filtered = filterProfanity(content);

    const message = new Message({
      sender: req.userId,
      receiver: receiverId,
      content: filtered.cleaned,
      roomId,
      isFiltered: filtered.wasFiltered
    });

    await message.save();
    await message.populate('sender', 'name avatar');

    res.status(201).json({ message });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

module.exports = router;
