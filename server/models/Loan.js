import mongoose from "mongoose";

const loanSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    book: { type: mongoose.Schema.Types.ObjectId, ref: "Book", required: true },
    issuedAt: { type: Date, default: Date.now },
    dueDate: { type: Date, required: true },
    returnedAt: { type: Date, default: null },
    status: { type: String, enum: ["issued", "returned"], default: "issued" },
    fineAmount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

loanSchema.index({ student: 1, status: 1 });
loanSchema.index({ book: 1, status: 1 });

export default mongoose.models.Loan || mongoose.model("Loan", loanSchema);
