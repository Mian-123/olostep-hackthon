import mongoose from 'mongoose';
const { Schema, model } = mongoose;

const BriefingItemSchema = new Schema({
  headline:      { type: String, required: true },
  summary:       { type: String, required: true },
  explanation:   { type: String, default: '' },
  category:      { type: String, enum: ['trend','speech','event','news','crypto'], default: 'news' },
  label:         { type: String, enum: ['fact','expectation','opinion'], required: true },
  marketImpact:  { type: String, default: 'neutral' },
  affectedPairs: [{ type: String }],
  instruments:   [{ type: String }],
  sourceUrl:     { type: String, required: true },
  sourceTitle:   { type: String, default: '' },
  importance:    { type: String, enum: ['high','medium','low'], default: 'medium' },
}, { _id: false });

const BriefingSchema = new Schema({
  date:  { type: String, required: true, index: true },
  items: [BriefingItemSchema],
}, { timestamps: true });

BriefingSchema.index({ date: 1 }, { unique: true });
export default model('Briefing', BriefingSchema);
