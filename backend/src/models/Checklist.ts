import mongoose, { Document, Schema } from 'mongoose';

export interface IChecklistItem {
  text: string;
  isCompleted: boolean;
  assignedTo?: mongoose.Types.ObjectId;
}

export interface IChecklist extends Document {
  tripId: mongoose.Types.ObjectId;
  type: 'personal' | 'shared';
  ownerId?: mongoose.Types.ObjectId; // Only if personal
  items: IChecklistItem[];
}

const ChecklistSchema: Schema = new Schema({
  tripId: { type: Schema.Types.ObjectId, ref: 'Trip', required: true },
  type: { type: String, enum: ['personal', 'shared'], required: true },
  ownerId: { type: Schema.Types.ObjectId, ref: 'User' },
  items: [{
    text: { type: String, required: true },
    isCompleted: { type: Boolean, default: false },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User' }
  }]
}, { timestamps: true });

export default mongoose.model<IChecklist>('Checklist', ChecklistSchema);
