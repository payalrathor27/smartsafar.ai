import mongoose, { Schema, Document } from "mongoose";

export interface IAccess extends Document {
  planId: string;
  userId: string;
  email: string;
}

const AccessSchema = new Schema<IAccess>(
  {
    planId: { type: String, required: true, index: true },
    userId: { type: String, required: true, index: true },
    email: { type: String, required: true },
  },
  { timestamps: true }
);

AccessSchema.index({ planId: 1, userId: 1 }, { unique: true });

export default mongoose.model<IAccess>("Access", AccessSchema);
