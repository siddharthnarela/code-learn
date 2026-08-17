const mongoose = require('mongoose');

const ACCEPTED_TYPES = ['github_link', 'other_link', 'pdf'];

const resourceSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    url: { type: String, required: true },
  },
  { _id: false }
);

const assignmentSchema = new mongoose.Schema(
  {
    description: { type: String, required: true },
    acceptedTypes: {
      type: [String],
      enum: ACCEPTED_TYPES,
      default: ['github_link'],
    },
  },
  { _id: false }
);

const topicSchema = new mongoose.Schema(
  {
    stageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Stage',
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    content: { type: String, default: '' }, // markdown
    resources: { type: [resourceSchema], default: [] },
    liveSessionLink: { type: String, default: '' }, // optional Google Meet URL
    assignment: { type: assignmentSchema, default: null },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

topicSchema.index({ stageId: 1, order: 1 });

module.exports = mongoose.model('Topic', topicSchema);
module.exports.ACCEPTED_TYPES = ACCEPTED_TYPES;
