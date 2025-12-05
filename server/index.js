require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const connectDB = require('./src/config/db');
const startDailyEmailJob = require('./src/utils/cron');

const authRoutes = require('./src/routes/authRoutes');
const expenseRoutes = require('./src/routes/expenseRoutes');
const cronRoutes = require('./src/routes/cronRoutes');

const app = express();

// Connect to database
connectDB();

// Middleware
app.use(helmet());
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173'
}));
app.use(express.json());
app.use(morgan('dev'));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/cron', cronRoutes);

app.get('/', (req, res) => {
    res.send('SpendFlow API is running');
});

// Start Cron Job (Only if not in Vercel)
if (!process.env.VERCEL) {
    // Check if startDailyEmailJob is function or object (handling refactor)
    if (typeof startDailyEmailJob === 'function') {
        startDailyEmailJob();
    } else if (typeof startDailyEmailJob.startDailyEmailJob === 'function') {
        startDailyEmailJob.startDailyEmailJob();
    }
}

const PORT = process.env.PORT || 5000;

// Export for Vercel
if (process.env.VERCEL) {
    module.exports = app;
} else {
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}
