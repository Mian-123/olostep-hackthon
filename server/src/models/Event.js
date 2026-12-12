import mongoose from 'mongoose';
const { Schema, model } = mongoose;

const PriorOutcomeSchema = new Schema({
  date: { type: String }, summary: { type: String }, sourceUrl: { type: String },
}, { _id: false });

const EventSchema = new Schema({
  name:           { type: String, required: true },
  eventDate:      { type: Date,   required: true, index: true },
  currency:       { type: String },
  impact:         { type: String, enum: ['low','medium','high'], default: 'high' },
  impactScore:    { type: Number, default: 5 },
  dangerWindow:   { type: String },
  description:    { type: String },
  forexForecast:  { type: String, default: '' },
  cryptoForecast: { type: String, default: '' },
  dailyAlert:     { type: String, default: '' },
  affectedPairs:  [{ type: String }],
  priorOutcomes:  [PriorOutcomeSchema],
  sourceUrl:      { type: String, required: true },
  sourceTitle:    { type: String, default: '' },
}, { timestamps: true });

export default model('Event', EventSchema);
