const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');
const { filterProfanity } = require('../middleware/profanityFilter');

const onlineUsers = new Map();

const setupSocket = (io) => {
  // Socket authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId);

      if (!user || user.isBanned) {
        return next(new Error('Authentication failed'));
      }

      socket.userId = decoded.userId;
      socket.userName = user.name;
      next();
    } catch (error) {
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', async (socket) => {
    console.log(`User connected: ${socket.userName} (${socket.userId})`);

    // Mark user as online
    onlineUsers.set(socket.userId, socket.id);
    await User.findByIdAndUpdate(socket.userId, {
      isOnline: true,
      socketId: socket.id
    });

    io.emit('user:online', { userId: socket.userId });

    // Join a chat room
    socket.on('room:join', (roomId) => {
      socket.join(roomId);
      console.log(`${socket.userName} joined room ${roomId}`);
      socket.to(roomId).emit('room:user-joined', {
        userId: socket.userId,
        userName: socket.userName
      });
    });

    // Leave a chat room
    socket.on('room:leave', (roomId) => {
      socket.leave(roomId);
      socket.to(roomId).emit('room:user-left', {
        userId: socket.userId,
        userName: socket.userName
      });
    });

    // Send a message
    socket.on('message:send', async (data) => {
      try {
        const { content, receiverId, roomId } = data;

        // Apply profanity filter
        const filtered = filterProfanity(content);

        // Check abuse threshold
        if (filtered.wasFiltered) {
          socket.abuseCount = (socket.abuseCount || 0) + 1;

          if (socket.abuseCount >= 5) {
            socket.emit('message:abuse-warning', {
              message: 'You have been disconnected due to repeated use of inappropriate language.'
            });
            socket.disconnect();
            return;
          }

          socket.emit('message:abuse-warning', {
            message: 'Your message contained inappropriate language and was filtered.',
            count: socket.abuseCount
          });
        }

        const message = new Message({
          sender: socket.userId,
          receiver: receiverId,
          content: filtered.cleaned,
          roomId,
          isFiltered: filtered.wasFiltered
        });

        await message.save();
        await message.populate('sender', 'name avatar');

        io.to(roomId).emit('message:received', {
          _id: message._id,
          sender: message.sender,
          receiver: message.receiver,
          content: message.content,
          roomId: message.roomId,
          isFiltered: message.isFiltered,
          createdAt: message.createdAt
        });
      } catch (error) {
        console.error('Socket message error:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Typing indicators
    socket.on('typing:start', (data) => {
      socket.to(data.roomId).emit('typing:start', {
        userId: socket.userId,
        userName: socket.userName
      });
    });

    socket.on('typing:stop', (data) => {
      socket.to(data.roomId).emit('typing:stop', {
        userId: socket.userId
      });
    });

    // WebRTC signaling
    socket.on('video:call-request', (data) => {
      const { roomId, to } = data;
      const targetSocketId = onlineUsers.get(to);
      if (targetSocketId) {
        io.to(targetSocketId).emit('video:incoming-call', {
          from: socket.userId,
          fromName: socket.userName,
          roomId
        });
      }
    });

    socket.on('video:call-accept', (data) => {
      const { to, roomId } = data;
      const targetSocketId = onlineUsers.get(to);
      if (targetSocketId) {
        io.to(targetSocketId).emit('video:call-accepted', {
          from: socket.userId,
          roomId
        });
      }
    });

    socket.on('video:call-reject', (data) => {
      const { to } = data;
      const targetSocketId = onlineUsers.get(to);
      if (targetSocketId) {
        io.to(targetSocketId).emit('video:call-rejected', {
          from: socket.userId
        });
      }
    });

    socket.on('video:offer', (data) => {
      const { to, offer } = data;
      const targetSocketId = onlineUsers.get(to);
      if (targetSocketId) {
        io.to(targetSocketId).emit('video:offer', {
          from: socket.userId,
          offer
        });
      }
    });

    socket.on('video:answer', (data) => {
      const { to, answer } = data;
      const targetSocketId = onlineUsers.get(to);
      if (targetSocketId) {
        io.to(targetSocketId).emit('video:answer', {
          from: socket.userId,
          answer
        });
      }
    });

    socket.on('video:ice-candidate', (data) => {
      const { to, candidate } = data;
      const targetSocketId = onlineUsers.get(to);
      if (targetSocketId) {
        io.to(targetSocketId).emit('video:ice-candidate', {
          from: socket.userId,
          candidate
        });
      }
    });

    socket.on('video:end-call', (data) => {
      const { to } = data;
      const targetSocketId = onlineUsers.get(to);
      if (targetSocketId) {
        io.to(targetSocketId).emit('video:call-ended', {
          from: socket.userId
        });
      }
    });

    // Disconnect
    socket.on('disconnect', async () => {
      console.log(`User disconnected: ${socket.userName}`);
      onlineUsers.delete(socket.userId);
      await User.findByIdAndUpdate(socket.userId, {
        isOnline: false,
        socketId: null
      });
      io.emit('user:offline', { userId: socket.userId });
    });
  });
};

module.exports = setupSocket;
