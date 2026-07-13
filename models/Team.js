const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema({
  teamName: { type: String, required: true, trim: true, unique: true },
  city: { type: String, required: true, trim: true },
  logo: { type: String, trim: true, default: null },
  selectedPlayers: [
    {
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
      username: { type: String, required: true, trim: true, lowercase: true },
    }
  ],
}, { timestamps: true });

module.exports = mongoose.model('Team', teamSchema, 'Teams');
