import mongoose, { Schema, Document } from "mongoose";

export interface IUser extends Document {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  credits: number;
  freeCredits: number;
  createdAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    firstName: { type: String },
    lastName: { type: String },
    credits: { type: Number, default: 0 },
    freeCredits: { type: Number, default: 2 },
  },
  { timestamps: true }
);

export default mongoose.model<IUser>("User", UserSchema);
