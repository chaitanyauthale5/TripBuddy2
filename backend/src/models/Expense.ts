import mongoose, { Document, Schema } from 'mongoose';

export interface IExpense extends Document {
  tripId: mongoose.Types.ObjectId;
  paidBy: mongoose.Types.ObjectId;
  amount: number;
  description: string;
  category: string;
  splitBetween: Array<{
    userId: mongoose.Types.ObjectId;
    amountOwed: number;
  }>;
}

const ExpenseSchema: Schema = new Schema({
  tripId: { type: Schema.Types.ObjectId, ref: 'Trip', required: true },
  paidBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true },
  description: { type: String, required: true },
  category: { type: String, required: true },
  splitBetween: [{
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    amountOwed: { type: Number, required: true }
  }]
}, { timestamps: true });

export default mongoose.model<IExpense>('Expense', ExpenseSchema);
