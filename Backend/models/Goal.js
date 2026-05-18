import mongoose from "mongoose";

const weightEntrySchema = new mongoose.Schema(
  {
    weight: { type: Number, required: true },
    date: { type: Date, default: Date.now },
  },
  { _id: false }
);

const goalSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: ["lose", "gain"],
      required: true,
    },
    currentWeight: {
      type: Number,
      required: true,
    },
    targetWeight: {
      type: Number,
      required: true,
    },
    deadline: {
      type: Date,
      required: true,
    },
    startWeight: {
      type: Number,
      required: true,
    },
    weightHistory: {
      type: [weightEntrySchema],
      default: [],
    },
  },
  { timestamps: true }
);

export default mongoose.model("Goal", goalSchema);
