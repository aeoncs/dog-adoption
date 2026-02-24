const mongoose = require("mongoose");

const DogSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },

    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    // Adoption fields:
    adoptedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    adoptedAt: { type: Date, default: null },
    thankYouMessage: { type: String, default: null }
  },
  { timestamps: true }
);


DogSchema.virtual("status").get(function () {
  return this.adoptedBy ? "adopted" : "available";
});

module.exports = mongoose.model("Dog", DogSchema);
