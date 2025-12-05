const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    isVerified: { type: Boolean, default: false },
    settings: {
        receiveDailyEmail: { type: Boolean, default: true },
        timezone: { type: String, default: 'Asia/Kolkata' }, // Default can be overwritten
        defaultCurrency: { type: String, default: 'INR' },
    },
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
