const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  mobile: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  username: { type: String, required: true, unique: true, trim: true, lowercase: true },
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  logo: { type: String, trim: true, default: null },
  dob: { type: Date, required: true },
  age: { type: Number, required: true },
  password: { type: String, required: true },
  playerRole: { type: String, enum: ['Batsmen', 'Opening Batsmen', 'Middle Order Batsmen', 'Wicket Keeper', 'Wicket Keeper Batsmen', 'Wicket Keeper Bowler', 'All-Rounder', 'Bowler', 'None'], required: true },
  battingStyle: { type: String, enum: ['Right Hand Bat', 'Left Hand Bat', 'None'], required: true },
  bowlingStyle: { type: String, enum: ['Right Arm Fast', 'Right Arm Medium', 'Left Arm Fast', 'Left Arm Medium', 'Left Arm Orthodox', 'Left Arm Chinaman', 'Right Arm Off Break', 'Right Arm Leg Break', 'None'], required: true },
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema, 'Users');
