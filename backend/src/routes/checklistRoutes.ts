import express, { Response } from 'express';
import { verifyToken, AuthRequest } from '../middleware/authMiddleware';
import Checklist from '../models/Checklist';

const router = express.Router({ mergeParams: true });

// Create or get checklist
router.get('/', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.dbUser) return res.status(401).json({ message: 'Unauthorized' });

    const { tripId } = req.params;
    const { type } = req.query; // 'shared' or 'personal'

    let query: any = { tripId, type };
    if (type === 'personal') {
      query.ownerId = req.dbUser._id;
    }

    let checklist = await Checklist.findOne(query);
    
    // Auto-create if doesn't exist
    if (!checklist) {
      checklist = new Checklist({
        tripId,
        type,
        ownerId: type === 'personal' ? req.dbUser._id : undefined,
        items: []
      });
      await checklist.save();
    }

    res.json(checklist);
  } catch (error) {
    console.error('Error fetching checklist:', error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// Add item to checklist
router.post('/items', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const { tripId } = req.params;
    const { type, text } = req.body;
    
    let query: any = { tripId, type };
    if (type === 'personal') query.ownerId = req.dbUser._id;

    const checklist = await Checklist.findOne(query);
    if (!checklist) return res.status(404).json({ message: 'Checklist not found' });

    checklist.items.push({ text, isCompleted: false } as any);
    await checklist.save();

    res.json(checklist);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

export default router;
