const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Otp = require('../models/Otp');
const sendEmail = require('../utils/sendEmail');

const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: '30d',
    });
};

const generateOTP = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

// @desc    Register new user
// @route   POST /api/auth/signup
// @access  Public
const registerUser = async (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ message: 'Please add all fields' });
    }

    // Check if user exists
    const userExists = await User.findOne({ email });

    if (userExists) {
        return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = await User.create({
        name,
        email,
        passwordHash: hashedPassword,
        isVerified: false
    });

    if (user) {
        // Generate and send OTP
        const code = generateOTP();
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

        await Otp.create({
            userId: user._id,
            code,
            type: 'EMAIL_VERIFICATION',
            expiresAt,
        });

        try {
            await sendEmail({
                to: user.email,
                subject: 'Verify your SpendFlow account',
                html: `
          <div style="font-family: sans-serif; text-align: center; color: #333;">
            <h2>Verify your SpendFlow account</h2>
            <p>Your verification code is:</p>
            <h1 style="color: #0d9488; letter-spacing: 5px;">${code}</h1>
            <p>This code expires in 10 minutes.</p>
          </div>
        `,
            });
        } catch (error) {
            console.log("Failed to send email", error)
            // We still return success but maybe warn? Or just let them resend.
        }

        res.status(201).json({
            _id: user.id,
            name: user.name,
            email: user.email,
            message: 'User registered. Please verify your email.',
            isVerified: false
        });
    } else {
        res.status(400).json({ message: 'Invalid user data' });
    }
};

// @desc    Verify OTP
// @route   POST /api/auth/verify-otp
// @access  Public
const verifyOtp = async (req, res) => {
    const { email, code } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
        return res.status(400).json({ message: 'User not found' });
    }

    const otpRecord = await Otp.findOne({
        userId: user._id,
        code,
        type: 'EMAIL_VERIFICATION',
        expiresAt: { $gt: Date.now() },
    });

    if (!otpRecord) {
        return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    // Verify user
    user.isVerified = true;
    await user.save();

    // Remove OTP
    await Otp.deleteOne({ _id: otpRecord._id });

    res.json({
        _id: user.id,
        name: user.name,
        email: user.email,
        token: generateToken(user._id),
        isVerified: true,
    });
};

// @desc    Resend OTP
// @route   POST /api/auth/resend-otp
// @access  Public
const resendOtp = async (req, res) => {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
        return res.status(400).json({ message: 'User not found' });
    }

    if (user.isVerified) {
        return res.status(400).json({ message: 'User already verified' });
    }

    // Generate and send OTP
    const code = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Invalidate old OTPs
    await Otp.deleteMany({ userId: user._id, type: 'EMAIL_VERIFICATION' });

    await Otp.create({
        userId: user._id,
        code,
        type: 'EMAIL_VERIFICATION',
        expiresAt,
    });

    try {
        await sendEmail({
            to: user.email,
            subject: 'Resend: Verify your SpendFlow account',
            html: `
            <div style="font-family: sans-serif; text-align: center; color: #333;">
              <h2>Verify your SpendFlow account</h2>
              <p>Your new verification code is:</p>
              <h1 style="color: #0d9488; letter-spacing: 5px;">${code}</h1>
              <p>This code expires in 10 minutes.</p>
            </div>
          `,
        });
        res.json({ message: 'OTP resent successfully' });
    } catch (error) {
        res.status(500).json({ message: "Failed to send email" });
    }
}

// @desc    Authenticate a user
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
    const { email, password } = req.body;

    // Check for user email
    const user = await User.findOne({ email });

    if (user && (await bcrypt.compare(password, user.passwordHash))) {
        if (!user.isVerified) {
            return res.status(401).json({ message: 'Please verify your email first', isVerified: false });
        }
        res.json({
            _id: user.id,
            name: user.name,
            email: user.email,
            token: generateToken(user._id),
            settings: user.settings
        });
    } else {
        res.status(400).json({ message: 'Invalid credentials' });
    }
};

// @desc    Get user data
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
    res.status(200).json(req.user);
};

// @desc    Update user details
// @route   PUT /api/auth/updatedetails
// @access  Private
const updateUserDetails = async (req, res) => {
    // Basic update logic
    const user = await User.findById(req.user.id);

    if (user) {
        user.name = req.body.name || user.name;
        if (req.body.receiveDailyEmail !== undefined) user.settings.receiveDailyEmail = req.body.receiveDailyEmail;
        if (req.body.defaultCurrency) user.settings.defaultCurrency = req.body.defaultCurrency;

        const updatedUser = await user.save();

        res.json({
            _id: updatedUser.id,
            name: updatedUser.name,
            email: updatedUser.email,
            token: generateToken(updatedUser._id),
            settings: updatedUser.settings
        });
    } else {
        res.status(404).json({ message: 'User not found' });
    }
};

module.exports = {
    registerUser,
    verifyOtp,
    resendOtp,
    loginUser,
    getMe,
    updateUserDetails,
};
