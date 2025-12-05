const Expense = require('../models/Expense');
const mongoose = require('mongoose');

// Helper to get start date based on period
const getStartDate = (period) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    switch (period) {
        case 'today':
            return today;
        case 'week':
            // Start of current week (Sunday) or last 7 days? Req says "This week". Assuming Start of week.
            // Usually "This week" means starting Sunday or Monday. Let's do last 7 days for simplicity or start of week.
            // Let's go with "Start of this week (Sunday)".
            const day = today.getDay();
            const diff = today.getDate() - day; // adjust when day is sunday
            return new Date(today.setDate(diff));
        case 'month':
            return new Date(now.getFullYear(), now.getMonth(), 1);
        case 'last3months':
            // Last 3 full months? Or last 3 months from now?
            // Req: "Last 3 months". Standard interpretation: From 3 months ago.
            const d3 = new Date(today);
            d3.setMonth(d3.getMonth() - 3);
            return d3;
        case 'last6months':
            const d6 = new Date(today);
            d6.setMonth(d6.getMonth() - 6);
            return d6;
        case 'year':
            return new Date(now.getFullYear(), 0, 1);
        case 'last2years':
            const d2y = new Date(today);
            d2y.setFullYear(d2y.getFullYear() - 2);
            return d2y;
        default:
            return new Date(0); // All time
    }
};

// @desc    Create new expense
// @route   POST /api/expenses
// @access  Private
const createExpense = async (req, res) => {
    const { date, category, amount, currency, paymentMethod, description, tags } = req.body;

    if (!category || !amount) {
        return res.status(400).json({ message: 'Please add category and amount' });
    }

    const expense = await Expense.create({
        userId: req.user.id, // from auth middleware
        date: date ? new Date(date) : undefined,
        category,
        amount,
        currency,
        paymentMethod,
        description,
        tags,
    });

    res.status(201).json(expense);
};

// @desc    Get expenses with filters
// @route   GET /api/expenses
// @access  Private
const getExpenses = async (req, res) => {
    // Query params: category, startDate, endDate, minAmount, maxAmount, sortBy, page, limit
    const { category, startDate, endDate, minAmount, maxAmount, sortBy, page = 1, limit = 10 } = req.query;

    const query = { userId: req.user.id };

    if (category) query.category = category;

    if (startDate || endDate) {
        query.date = {};
        if (startDate) query.date.$gte = new Date(startDate);
        if (endDate) query.date.$lte = new Date(endDate);
    }

    if (minAmount || maxAmount) {
        query.amount = {};
        if (minAmount) query.amount.$gte = Number(minAmount);
        if (maxAmount) query.amount.$lte = Number(maxAmount);
    }

    let sort = { date: -1 }; // Default: Latest first
    if (sortBy) {
        if (sortBy === 'amount') sort = { amount: -1 };
        else if (sortBy === 'date') sort = { date: -1 };
    }

    const expenses = await Expense.find(query)
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(Number(limit));

    const total = await Expense.countDocuments(query);

    res.json({
        expenses,
        page: Number(page),
        pages: Math.ceil(total / limit),
        total,
    });
};

// @desc    Get expense stats
// @route   GET /api/expenses/stats
// @access  Private
const getExpenseStats = async (req, res) => {
    const { period } = req.query;
    const startDate = getStartDate(period);
    const endDate = new Date(); // now

    // Total spent
    const stats = await Expense.aggregate([
        {
            $match: {
                userId: new mongoose.Types.ObjectId(req.user.id),
                date: { $gte: startDate, $lte: endDate },
            },
        },
        {
            $group: {
                _id: null,
                totalSpent: { $sum: '$amount' },
                count: { $sum: 1 },
            },
        },
    ]);

    // Category breakdown
    const categoryStats = await Expense.aggregate([
        {
            $match: {
                userId: new mongoose.Types.ObjectId(req.user.id),
                date: { $gte: startDate, $lte: endDate },
            },
        },
        {
            $group: {
                _id: '$category',
                total: { $sum: '$amount' },
                count: { $sum: 1 },
            },
        },
        { $sort: { total: -1 } }
    ]);

    // Daily stats for chart
    const dailyStats = await Expense.aggregate([
        {
            $match: {
                userId: new mongoose.Types.ObjectId(req.user.id),
                date: { $gte: startDate, $lte: endDate },
            },
        },
        {
            $group: {
                _id: { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
                total: { $sum: '$amount' },
            },
        },
        { $sort: { _id: 1 } }
    ]);


    res.json({
        totalSpent: stats[0]?.totalSpent || 0,
        transactionCount: stats[0]?.count || 0,
        categoryBreakdown: categoryStats,
        dailyStats: dailyStats
    });
};

// @desc    Update expense
// @route   PUT /api/expenses/:id
// @access  Private
const updateExpense = async (req, res) => {
    const expense = await Expense.findById(req.params.id);

    if (!expense) {
        return res.status(404).json({ message: 'Expense not found' });
    }

    // Check user
    if (expense.userId.toString() !== req.user.id) {
        return res.status(401).json({ message: 'User not authorized' });
    }

    const updatedExpense = await Expense.findByIdAndUpdate(
        req.params.id,
        req.body,
        { new: true }
    );

    res.json(updatedExpense);
};

// @desc    Delete expense
// @route   DELETE /api/expenses/:id
// @access  Private
const deleteExpense = async (req, res) => {
    const expense = await Expense.findById(req.params.id);

    if (!expense) {
        return res.status(404).json({ message: 'Expense not found' });
    }

    // Check user
    if (expense.userId.toString() !== req.user.id) {
        return res.status(401).json({ message: 'User not authorized' });
    }

    await expense.deleteOne();

    res.json({ id: req.params.id });
};

module.exports = {
    createExpense,
    getExpenses,
    getExpenseStats,
    updateExpense,
    deleteExpense,
};
