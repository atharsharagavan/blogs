import mongoose from "mongoose";

const interactionSchema = new mongoose.Schema({
  postId: { type: mongoose.Schema.Types.ObjectId, ref: "Blog", required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  type: { type: String, enum: ["like", "bookmark"], required: true },
}, { timestamps: true });

interactionSchema.index({ postId: 1, userId: 1, type: 1 }, { unique: true });

const Interaction = mongoose.models.Interaction || mongoose.model("Interaction", interactionSchema);
export default Interaction;
