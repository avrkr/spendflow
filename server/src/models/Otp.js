const mongoose = require('mongoose');

const otpSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    code: { type: String, required: true },
    type: { type: String, enum: ['EMAIL_VERIFICATION', 'PASSWORD_RESET'], default: 'EMAIL_VERIFICATION' },
    expiresAt: { type: Date, required: true },
}, { timestamps: true });

// Auto expire document after expiresAt
// Note: TTL indexes work on a field with a Date value. 
// A better approach often is to set index on `createdAt` or specific TTL index. 
// For exact expiry, we will check in logic, but let's add a TTL on expiresAt to auto-clean.
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('Otp', otpSchema);
