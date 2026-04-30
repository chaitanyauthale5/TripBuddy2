import { Request, Response, NextFunction } from 'express';
import admin from '../config/firebase';
import User from '../models/User';

export interface AuthRequest extends Request {
  user?: any; // Decoded Firebase token
  dbUser?: any; // MongoDB user document
}

export const verifyToken = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'No token provided' });
  }

  try {
    const decodedToken = await admin.auth().verifyIdToken(token);
    req.user = decodedToken;
    
    // Also attach DB user if exists
    const dbUser = await User.findOne({ firebaseUid: decodedToken.uid });
    if (dbUser) {
      req.dbUser = dbUser;
    }
    
    next();
  } catch (error) {
    console.error('Error verifying Firebase token:', error);
    res.status(401).json({ message: 'Invalid token' });
  }
};
