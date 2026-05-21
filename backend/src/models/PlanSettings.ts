import mongoose, { Schema, Document, Types } from "mongoose";

export interface IPlanSettings extends Document {
  _id: Types.ObjectId;
  userId: string;
  planId: string;
  currencyCode?: string;
  activityPreferences?: string[];
  fromDate?: number;
  toDate?: number;
  companion?: string;
  isPublished?: boolean;
}

const PlanSettingsSchema = new Schema<IPlanSettings>(
  {
    userId: { type: String, required: true },
    planId: { type: String, required: true, index: true },
    currencyCode: { type: String },
    activityPreferences: [{ type: String }],
    fromDate: { type: Number },
    toDate: { type: Number },
    companion: { type: String },
    isPublished: { type: Boolean, default: false },
  },
  { timestamps: true }
);

PlanSettingsSchema.index({ planId: 1, userId: 1 }, { unique: true });

export default mongoose.model<IPlanSettings>("PlanSettings", PlanSettingsSchema);
