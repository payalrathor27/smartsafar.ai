import mongoose, { Schema, Document } from "mongoose";

export interface IFeedback extends Document {
  userId: string;
  planId?: string;
  message: string;
  label: "issue" | "idea" | "question" | "complaint" | "featurerequest" | "other";
}

const FeedbackSchema = new Schema<IFeedback>(
  {
    userId: { type: String, required: true, index: true },
    planId: { type: String },
    message: { type: String, required: true },
    label: {
      type: String,
      required: true,
      enum: ["issue", "idea", "question", "complaint", "featurerequest", "other"],
    },
  },
  { timestamps: true }
);

export default mongoose.model<IFeedback>("Feedback", FeedbackSchema);
