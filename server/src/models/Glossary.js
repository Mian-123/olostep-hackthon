/**
 * Glossary model
 * Simple key/value store for trading terms shown to beginners in Trade Ready.
 */

import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const GlossarySchema = new Schema({
  term:        { type: String, required: true },
  definition:  { type: String, required: true },
  example:     { type: String, default: '' },
  tags:        [{ type: String }],  // e.g. ['risk', 'position-sizing']
}, { timestamps: true });

// Single index definition — unique enforced here only
GlossarySchema.index({ term: 1 }, { unique: true });

export default model('Glossary', GlossarySchema);
