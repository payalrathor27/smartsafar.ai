import mongoose, { Schema, Document, Types } from "mongoose";

export type ExpenseCategory =
  | "food"
  | "commute"
  | "shopping"
  | "gifts"
  | "accomodations"
  | "others";

export interface IExpense extends Document {
  _id: Types.ObjectId;
  planId: string;
  userId: string;
  amount: number;
  purpose: string;
  category: ExpenseCategory;
  date: string;
  createdAt: Date;
}

const ExpenseSchema = new Schema<IExpense>(
  {
    planId: { type: String, required: true, index: true },
    userId: { type: String, required: true },
    amount: { type: Number, required: true },
    purpose: { type: String, required: true },
    category: {
      type: String,
      required: true,
      enum: ["food", "commute", "shopping", "gifts", "accomodations", "others"],
    },
    date: { type: String, required: true },
  },
  { timestamps: true }
);

export default mongoose.model<IExpense>("Expense", ExpenseSchema);
