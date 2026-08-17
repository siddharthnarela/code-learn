const mongoose = require('mongoose');

const stageSchema = new mongoose.Schema(
  {
    trackId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Track',
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

stageSchema.index({ trackId: 1, order: 1 });

module.exports = mongoose.model('Stage', stageSchema);
