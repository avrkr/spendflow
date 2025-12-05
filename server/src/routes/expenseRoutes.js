const express = require('express');
const router = express.Router();
const {
    createExpense,
    getExpenses,
    getExpenseStats,
    updateExpense,
    deleteExpense,
} = require('../controllers/expenseController');
const { protect } = require('../middleware/authMiddleware');

router.route('/')
    .post(protect, createExpense)
    .get(protect, getExpenses);

router.route('/stats').get(protect, getExpenseStats);

router.route('/:id')
    .put(protect, updateExpense)
    .delete(protect, deleteExpense);

module.exports = router;
