import mongoose from "mongoose";

const bookSchema = new mongoose.Schema(
  {
    isbn: { type: String, required: true, unique: true, trim: true },
    callNumber: { type: String, trim: true, default: "GEN-001" },
    title: { type: String, required: true, trim: true },
    author: { type: String, required: true, trim: true },
    publisher: { type: String, trim: true, default: "Academic Press" },
    publicationYear: { type: Number, default: 2024 },
    category: { type: String, required: true, trim: true },
    shelfLocation: { type: String, trim: true, default: "Floor 2 · Stack A" },
    synopsis: { type: String, trim: true, default: "" },
    totalCopies: { type: Number, required: true, min: 1 },
    availableCopies: { type: Number, required: true, min: 0 },
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

bookSchema.index({ title: "text", author: "text", isbn: "text", category: "text" });

export default mongoose.models.Book || mongoose.model("Book", bookSchema);
