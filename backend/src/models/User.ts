import mongoose, { Document, Schema } from 'mongoose';

export interface IUser extends Document {
  firebaseUid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  preferences: {
    currency: string;
    theme: string;
  };
}

const UserSchema: Schema = new Schema({
  firebaseUid: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  displayName: { type: String },
  photoURL: { type: String },
  preferences: {
    currency: { type: String, default: 'USD' },
    theme: { type: String, default: 'dark' }
  }
}, { timestamps: true });

export default mongoose.model<IUser>('User', UserSchema);
