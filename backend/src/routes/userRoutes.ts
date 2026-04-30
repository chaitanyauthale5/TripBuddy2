import express, { Request, Response } from 'express';
import { verifyToken, AuthRequest } from '../middleware/authMiddleware';
import User from '../models/User';

const router = express.Router();

// Sync Firebase User with MongoDB
router.post('/sync', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const { email, name, picture } = req.user;
    const firebaseUid = req.user.uid;

    let user = await User.findOne({ firebaseUid });

    if (!user) {
      user = new User({
        firebaseUid,
        email,
        displayName: name || '',
        photoURL: picture || ''
      });
      await user.save();
    } else {
      // Update info if changed
      user.email = email;
      if (name) user.displayName = name;
      if (picture) user.photoURL = picture;
      await user.save();
    }

    res.json({ message: 'User synced successfully', user });
  } catch (error) {
    console.error('Error syncing user:', error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// Get current user profile
router.get('/profile', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.dbUser) {
      return res.status(404).json({ message: 'User not found in database' });
    }
    res.json(req.dbUser);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

export default router;
