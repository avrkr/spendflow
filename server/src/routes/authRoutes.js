const express = require('express');
const router = express.Router();
const {
    registerUser,
    verifyOtp,
    resendOtp,
    loginUser,
    getMe,
    updateUserDetails,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

router.post('/signup', registerUser);
router.post('/verify-otp', verifyOtp);
router.post('/resend-otp', resendOtp);
router.post('/login', loginUser);
router.get('/me', protect, getMe);
router.put('/updatedetails', protect, updateUserDetails);

module.exports = router;
