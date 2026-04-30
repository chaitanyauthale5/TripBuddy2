import express, { Response } from 'express';
import { verifyToken, AuthRequest } from '../middleware/authMiddleware';
import Trip from '../models/Trip';
import Message from '../models/Message';
import nodemailer from 'nodemailer';
const router = express.Router();

// Create a new trip
router.post('/', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.dbUser) return res.status(401).json({ message: 'Unauthorized' });

    const { name, destination, startDate, endDate, inviteCode: providedCode } = req.body;
    
    // Use provided code or generate simple 6-char alphanumeric invite code
    const inviteCode = providedCode || Math.random().toString(36).substring(2, 8).toUpperCase();

    const newTrip = new Trip({
      name,
      destination,
      startDate,
      endDate,
      inviteCode,
      captainId: req.dbUser._id,
      members: [{ userId: req.dbUser._id, role: 'captain', status: 'joined' }]
    });

    await newTrip.save();
    await newTrip.populate('members.userId', 'displayName email photoURL');
    res.status(201).json(newTrip);
  } catch (error) {
    console.error('Error creating trip:', error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// Get all trips for the current user
router.get('/', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.dbUser) return res.status(401).json({ message: 'Unauthorized' });

    const trips = await Trip.find({
      'members.userId': req.dbUser._id
    }).sort({ startDate: 1 }).populate('members.userId', 'displayName email photoURL');

    res.json(trips);
  } catch (error) {
    console.error('Error fetching trips:', error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// Get a specific trip by ID
router.get('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.dbUser) return res.status(401).json({ message: 'Unauthorized' });

    const trip = await Trip.findById(req.params.id)
      .populate('members.userId', 'displayName email photoURL');

    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    // Verify user is a member
    const isMember = trip.members.some(m => m.userId._id.toString() === req.dbUser._id.toString());
    if (!isMember) {
      return res.status(403).json({ message: 'Not a member of this trip' });
    }

    res.json(trip);
  } catch (error) {
    console.error('Error fetching trip details:', error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// Get messages for trip
router.get('/:id/messages', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.dbUser) return res.status(401).json({ message: 'Unauthorized' });
    const messages = await Message.find({ tripId: req.params.id }).sort({ createdAt: 1 });
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

// Join a trip via invite code
router.post('/join', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.dbUser) return res.status(401).json({ message: 'Unauthorized' });

    const { inviteCode } = req.body;
    if (!inviteCode) return res.status(400).json({ message: 'Invite code required' });

    const trip = await Trip.findOne({ inviteCode: inviteCode.toUpperCase() });
    
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found or invalid invite code' });
    }

    // Check if user is already a member
    const isMember = trip.members.some(m => m.userId.toString() === req.dbUser._id.toString());
    if (isMember) {
      return res.status(400).json({ message: 'You are already a member of this trip' });
    }

    // Add user as member
    trip.members.push({ userId: req.dbUser._id, role: 'member', status: 'joined' });
    await trip.save();
    await trip.populate('members.userId', 'displayName email photoURL');

    res.json(trip);
  } catch (error) {
    console.error('Error joining trip:', error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// Send email invitation
router.post('/:id/invite', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.dbUser) return res.status(401).json({ message: 'Unauthorized' });
    const { email } = req.body;
    const trip = await Trip.findById(req.params.id);
    
    if (!trip) return res.status(404).json({ message: 'Trip not found' });

    // Use real SMTP credentials from .env
    const smtpPort = Number(process.env.SMTP_PORT) || 587;
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: smtpPort,
      secure: smtpPort === 465,
      family: 4, // Force IPv4 to prevent ENETUNREACH on IPv6-broken networks
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const frontendUrl = process.env.FRONTEND_URL || "https://trip-buddy-cp.vercel.app";

    const info = await transporter.sendMail({
      from: `"GTripBuddy" <${process.env.SMTP_USER}>`,
      to: email,
      subject: `You're invited to join ${trip.name} on GTripBuddy!`,
      text: `Join the trip using the code: ${trip.inviteCode}`,
      html: `<b>You have been invited to join the trip <i>${trip.name}</i>!</b><br/>Your invite code is: <b>${trip.inviteCode}</b><br/><a href="${frontendUrl}/join?code=${trip.inviteCode}">Login and join here</a>`,
    });

    console.log("Message sent: %s", info.messageId);
    console.log("Preview URL: %s", nodemailer.getTestMessageUrl(info));

    res.json({ message: 'Invitation sent' });
  } catch (error) {
    console.error('Error sending email:', error);
    res.status(500).json({ message: 'Failed to send email' });
  }
});

// Delete a trip
router.delete('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.dbUser) return res.status(401).json({ message: 'Unauthorized' });
    
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ message: 'Trip not found' });
    
    // Check if the user is the captain
    const isCaptain = trip.captainId.toString() === req.dbUser._id.toString() || trip.members.some(m => m.userId.toString() === req.dbUser!._id.toString() && m.role === 'captain');
    if (!isCaptain) {
      return res.status(403).json({ message: 'Only the captain can delete this trip' });
    }
    
    await Trip.findByIdAndDelete(req.params.id);
    // Optionally delete related expenses, messages, etc.
    // await Expense.deleteMany({ tripId: req.params.id });
    // await Message.deleteMany({ tripId: req.params.id });
    
    res.json({ message: 'Trip deleted successfully' });
  } catch (error) {
    console.error('Error deleting trip:', error);
    res.status(500).json({ message: 'Server Error' });
  }
});

export default router;
