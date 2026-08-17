const mongoose = require('mongoose');

const trackSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    order: { type: Number, default: 0 },
    icon: { type: String, default: 'school' }, // maps to a react-native-paper / MaterialCommunityIcons name
  },
  { timestamps: true }
);

trackSchema.index({ order: 1 });

module.exports = mongoose.model('Track', trackSchema);
