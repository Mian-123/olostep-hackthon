/**
 * ClaimCheck model
 * Stores the result of a claim-check run for one pasted trading signal.
 * Each claim in `claims` has an individual verdict and evidence source.
 */

import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const VERDICTS = ['supported', 'contradicted', 'unverifiable', 'speculation', 'red_flag'];

const ClaimSchema = new Schema({
  text:        { type: String, required: true },
  verdict:     { type: String, enum: VERDICTS, required: true },
  explanation: { type: String, required: true },
  sourceUrl:   { type: String, default: null },
  sourceTitle: { type: String, default: '' },
}, { _id: false });

const ClaimCheckSchema = new Schema({
  rawSignal:   { type: String, required: true },  // original pasted text
  claims:      [ClaimSchema],
  redFlagCount: { type: Number, default: 0 },
}, { timestamps: true });

// Auto-compute redFlagCount before save (no-callback form for Mongoose 8+)
ClaimCheckSchema.pre('save', function () {
  this.redFlagCount = this.claims.filter(c => c.verdict === 'red_flag').length;
});

export default model('ClaimCheck', ClaimCheckSchema);
