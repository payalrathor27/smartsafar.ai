import mongoose, { Schema, Document } from "mongoose";

export interface IPayment extends Document {
  paymentId: string;
  email: string;
  phone?: string;
  amount: number;
  created_at: number;
  method: string;
  status: "authorized" | "captured" | "failed";
  currency: string;
}

const PaymentSchema = new Schema<IPayment>(
  {
    paymentId: { type: String, required: true, unique: true },
    email: { type: String, required: true, index: true },
    phone: { type: String, default: "" },
    amount: { type: Number, required: true },
    created_at: { type: Number, required: true },
    method: { type: String, required: true },
    status: {
      type: String,
      required: true,
      enum: ["authorized", "captured", "failed"],
    },
    currency: { type: String, required: true },
  },
  { timestamps: true }
);

export default mongoose.model<IPayment>("Payment", PaymentSchema);
