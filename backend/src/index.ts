import express, { Request, Response } from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db';
import { initFirebase } from './config/firebase';

import userRoutes from './routes/userRoutes';
import tripRoutes from './routes/tripRoutes';
import expenseRoutes from './routes/expenseRoutes';
import checklistRoutes from './routes/checklistRoutes';

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
  }
});

import Message from './models/Message';

// Socket logic
io.on('connection', (socket) => {
  console.log('User connected via websocket:', socket.id);

  socket.on('join_trip', (tripId) => {
    socket.join(tripId);
    console.log(`Socket ${socket.id} joined trip ${tripId}`);
  });

  socket.on('send_message', async (data) => {
    try {
      // Save message to DB
      const newMsg = new Message({
        tripId: data.tripId,
        senderId: data.senderId,
        text: data.text
      });
      await newMsg.save();
      // Emit to everyone in room including sender
      io.to(data.tripId).emit('receive_message', { ...data, _id: newMsg._id, createdAt: newMsg.createdAt });
    } catch (e) {
      console.error(e);
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Middleware
app.use(cors());
app.use(express.json());

// Initialize DB & Firebase
connectDB();
initFirebase();

// API Routes
app.use('/api/users', userRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/trips/:tripId/expenses', expenseRoutes);
app.use('/api/trips/:tripId/checklists', checklistRoutes);
//jnj
// Basic route to test server
app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', message: 'Backend is running correctly.' });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
