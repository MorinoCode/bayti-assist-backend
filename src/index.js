import http from 'http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import app from './app.js';
import connectDB from './config/db.js';

dotenv.config();

const PORT = process.env.PORT || 5000;
const server = http.createServer(app);

// Support comma-separated origins in CLIENT_URL for multi-origin deployments
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map(o => o.trim());

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Verify JWT on every connection — rejects unauthenticated sockets before any event fires
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('Authentication required'));
  try {
    socket.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    next(new Error('Invalid or expired token'));
  }
});

io.on('connection', (socket) => {
  // Each socket joins its own room so other sockets can target it directly
  socket.join(`user_${socket.user.id}`);

  // --- Location tracking ---
  socket.on('join-tracking', (employmentId) => {
    socket.join(`tracking_${employmentId}`);
  });

  socket.on('update-location', ({ employmentId, location }) => {
    socket.to(`tracking_${employmentId}`).emit('location-updated', location);
  });

  // --- WebRTC signaling relay (Mic & Cam) ---
  
  // Signaling for Mic
  socket.on('mic-request', ({ workerId }) => {
    io.to(`user_${workerId}`).emit('mic-request', { fromSocketId: socket.id });
  });
  socket.on('mic-offer', ({ toSocketId, offer }) => {
    io.to(toSocketId).emit('mic-offer', { offer, fromSocketId: socket.id });
  });
  socket.on('mic-answer', ({ toSocketId, answer }) => {
    io.to(toSocketId).emit('mic-answer', { answer });
  });
  socket.on('mic-ice-candidate', ({ toSocketId, candidate }) => {
    io.to(toSocketId).emit('mic-ice-candidate', { candidate });
  });
  socket.on('mic-stop', ({ toSocketId }) => {
    io.to(toSocketId).emit('mic-stop');
  });
  socket.on('mic-unavailable', ({ toSocketId, reason }) => {
    io.to(toSocketId).emit('mic-unavailable', { reason });
  });

  // Signaling for Camera
  socket.on('cam-request', ({ workerId }) => {
    io.to(`user_${workerId}`).emit('cam-request', { fromSocketId: socket.id });
  });
  socket.on('cam-offer', ({ toSocketId, offer }) => {
    io.to(toSocketId).emit('cam-offer', { offer, fromSocketId: socket.id });
  });
  socket.on('cam-answer', ({ toSocketId, answer }) => {
    io.to(toSocketId).emit('cam-answer', { answer });
  });
  socket.on('cam-ice-candidate', ({ toSocketId, candidate }) => {
    io.to(toSocketId).emit('cam-ice-candidate', { candidate });
  });
  socket.on('cam-stop', ({ toSocketId }) => {
    io.to(toSocketId).emit('cam-stop');
  });
  socket.on('cam-unavailable', ({ toSocketId, reason }) => {
    io.to(toSocketId).emit('cam-unavailable', { reason });
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

connectDB().then(() => {
  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT} [${process.env.NODE_ENV}]`);
  });
});
