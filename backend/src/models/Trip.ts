import mongoose, { Document, Schema } from 'mongoose';

export interface ITrip extends Document {
  name: string;
  destination: string;
  startDate: Date;
  endDate: Date;
  status: 'upcoming' | 'current' | 'completed';
  captainId: mongoose.Types.ObjectId;
  members: Array<{
    userId: mongoose.Types.ObjectId;
    role: 'captain' | 'member';
    status: 'pending' | 'joined';
  }>;
  route: Array<{
    location: string;
    coordinates?: { lat: number; lng: number };
    date?: Date;
  }>;
  inviteCode: string;
}

const TripSchema: Schema = new Schema({
  name: { type: String, required: true },
  destination: { type: String, required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  status: { type: String, enum: ['upcoming', 'current', 'completed'], default: 'upcoming' },
  captainId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  members: [{
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    role: { type: String, enum: ['captain', 'member'], default: 'member' },
    status: { type: String, enum: ['pending', 'joined'], default: 'joined' }
  }],
  route: [{
    location: { type: String },
    coordinates: { lat: Number, lng: Number },
    date: { type: Date }
  }],
  inviteCode: { type: String, unique: true }
}, { timestamps: true });

export default mongoose.model<ITrip>('Trip', TripSchema);
