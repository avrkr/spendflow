const cron = require('node-cron');
const User = require('../models/User');
const Expense = require('../models/Expense');
const sendEmail = require('./sendEmail');

const sendDailyEmails = async () => {
    // Use UTC or configured timezone for logging/logic if needed, 
    // but Date objects operate on system time or need explicit handling.
    // For simplicity, we stick to the logic we had.
    const timezone = process.env.TIMEZONE || 'UTC';
    console.log(`Executing daily expense email logic for ${timezone}`);

    try {
        const users = await User.find({ 'settings.receiveDailyEmail': true });

        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        const startOfYesterday = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate());
        const endOfYesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate());

        let sentCount = 0;

        for (const user of users) {
            const expenses = await Expense.find({
                userId: user._id,
                date: { $gte: startOfYesterday, $lt: endOfYesterday }
            });

            if (expenses.length > 0) {
                const total = expenses.reduce((acc, curr) => acc + curr.amount, 0);

                const categoryTotals = {};
                expenses.forEach(exp => {
                    categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + exp.amount;
                });

                let topCategory = '';
                let topAmount = 0;
                for (const [cat, amt] of Object.entries(categoryTotals)) {
                    if (amt > topAmount) {
                        topAmount = amt;
                        topCategory = cat;
                    }
                }

                const expenseRows = expenses.map(exp => `
                        <tr>
                            <td style="padding: 8px; border-bottom: 1px solid #ddd;">${exp.category}</td>
                            <td style="padding: 8px; border-bottom: 1px solid #ddd;">${exp.description || '-'}</td>
                            <td style="padding: 8px; border-bottom: 1px solid #ddd;">${exp.currency || 'INR'} ${exp.amount}</td>
                        </tr>
                    `).join('');

                const html = `
                        <div style="font-family: sans-serif; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 8px; overflow: hidden;">
                            <div style="background-color: #0d9488; padding: 20px; text-align: center; color: white;">
                                <h1 style="margin: 0;">SpendFlow</h1>
                                <p>Daily Summary - ${yesterday.toLocaleDateString()}</p>
                            </div>
                            <div style="padding: 20px;">
                                <h2>Yesterday's Total: ${expenses[0].currency || 'INR'} ${total}</h2>
                                <p>You spent most on <strong>${topCategory}</strong> yesterday.</p>
                                
                                <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
                                    <thead>
                                        <tr style="text-align: left; background-color: #f9fafb;">
                                            <th style="padding: 8px;">Category</th>
                                            <th style="padding: 8px;">Description</th>
                                            <th style="padding: 8px;">Amount</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${expenseRows}
                                    </tbody>
                                </table>
                            </div>
                            <div style="background-color: #f9fafb; padding: 15px; text-align: center; font-size: 12px; color: #666;">
                                <p>You received this email because you have daily reports enabled.</p>
                            </div>
                        </div>
                    `;

                await sendEmail({
                    to: user.email,
                    subject: `Your SpendFlow daily summary – ${yesterday.toLocaleDateString()}`,
                    html
                });
                sentCount++;
            }
        }
        return { success: true, count: sentCount };

    } catch (error) {
        console.error('Error running daily email job:', error);
        throw error;
    }
};

const startDailyEmailJob = () => {
    const timezone = process.env.TIMEZONE || 'UTC';

    // Schedule task to run at 00:00 every day
    cron.schedule('0 0 * * *', async () => {
        await sendDailyEmails();
    }, {
        scheduled: true,
        timezone: timezone
    });
};

module.exports = { startDailyEmailJob, sendDailyEmails };
