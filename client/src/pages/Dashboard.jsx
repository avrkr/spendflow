import { useState, useEffect } from 'react';
import ExpenseForm from '../components/ExpenseForm';
import api from '../api/axios';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp, Wallet, Calendar as CalendarIcon, DollarSign } from 'lucide-react';

const StatCard = ({ title, amount, icon: Icon, color }) => (
    <div className="bg-white overflow-hidden shadow rounded-lg px-4 py-5 sm:p-6 border-l-4 transition-transform hover:scale-[1.02]" style={{ borderColor: color }}>
        <div className="flex items-center">
            <div className="flex-shrink-0 bg-gray-50 rounded-md p-3">
                <Icon className="h-6 w-6" style={{ color: color }} aria-hidden="true" />
            </div>
            <div className="ml-5 w-0 flex-1">
                <dt className="text-sm font-medium text-gray-500 truncate">{title}</dt>
                <dd className="flex items-baseline">
                    <div className="text-2xl font-semibold text-gray-900">₹{amount.toLocaleString()}</div>
                </dd>
            </div>
        </div>
    </div>
);

const Dashboard = () => {
    const [stats, setStats] = useState({
        today: 0,
        week: 0,
        month: 0,
        year: 0
    });
    const [dailyData, setDailyData] = useState([]);
    const [recentExpenses, setRecentExpenses] = useState([]);

    const fetchStats = async () => {
        // We need to make parallel calls for different periods or adjust the API to return all summary.
        // The current API `getExpenseStats?period=...` returns total for that period.
        try {
            const [todayRes, weekRes, monthRes, yearRes, expenses] = await Promise.all([
                api.get('/expenses/stats?period=today'),
                api.get('/expenses/stats?period=week'),
                api.get('/expenses/stats?period=month'),
                api.get('/expenses/stats?period=year'),
                api.get('/expenses?limit=5')
            ]);

            setStats({
                today: todayRes.data.totalSpent,
                week: weekRes.data.totalSpent,
                month: monthRes.data.totalSpent,
                year: yearRes.data.totalSpent,
            });

            // Use month data for chart or week? Let's use Month for chart.
            setDailyData(monthRes.data.dailyStats || []);
            setRecentExpenses(expenses.data.expenses);

        } catch (error) {
            console.error("Failed to fetch dashboard data", error);
        }
    };

    useEffect(() => {
        fetchStats();
    }, []);

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard title="Spent Today" amount={stats.today} icon={DollarSign} color="#0d9488" />
                <StatCard title="This Week" amount={stats.week} icon={CalendarIcon} color="#6366f1" />
                <StatCard title="This Month" amount={stats.month} icon={Wallet} color="#8b5cf6" />
                <StatCard title="This Year" amount={stats.year} icon={TrendingUp} color="#ec4899" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main Chart Section */}
                <div className="lg:col-span-2 bg-white rounded-lg shadow-sm p-6 border border-gray-100">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">This Month's Spending</h3>
                    <div className="h-80 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={dailyData}>
                                <defs>
                                    <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#0d9488" stopOpacity={0.8} />
                                        <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                                <XAxis
                                    dataKey="_id"
                                    tickFormatter={(str) => {
                                        const date = new Date(str);
                                        return `${date.getDate()}/${date.getMonth() + 1}`;
                                    }}
                                    tick={{ fill: '#9ca3af', fontSize: 12 }}
                                    axisLine={false}
                                    tickLine={false}
                                />
                                <YAxis
                                    tick={{ fill: '#9ca3af', fontSize: 12 }}
                                    axisLine={false}
                                    tickLine={false}
                                    tickFormatter={(value) => `₹${value}`}
                                />
                                <Tooltip
                                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                                    formatter={(value) => [`₹${value}`, 'Spent']}
                                    labelFormatter={(label) => new Date(label).toLocaleDateString()}
                                />
                                <Area type="monotone" dataKey="total" stroke="#0d9488" fillOpacity={1} fill="url(#colorTotal)" strokeWidth={2} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Add Expense Form */}
                <div className="lg:col-span-1">
                    <ExpenseForm onSuccess={fetchStats} />
                </div>
            </div>

            {/* Recent Transactions */}
            <div className="bg-white shadow-sm rounded-lg border border-gray-100 overflow-hidden">
                <div className="px-4 py-5 sm:px-6 border-b border-gray-100 flex justify-between items-center">
                    <h3 className="text-lg leading-6 font-medium text-gray-900">Recent Transactions</h3>
                    <a href="/expenses" className="text-sm text-teal-600 hover:text-teal-500 font-medium">View All</a>
                </div>
                <ul role="list" className="divide-y divide-gray-100">
                    {recentExpenses.length === 0 ? (
                        <li className="px-4 py-8 text-center text-gray-500 italic">No expenses yet. Add one to see it here!</li>
                    ) : (
                        recentExpenses.map((expense) => (
                            <li key={expense._id} className="px-4 py-4 sm:px-6 hover:bg-gray-50 transition-colors">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center">
                                        <div className="flex-shrink-0 h-10 w-10 rounded-full bg-teal-50 flex items-center justify-center text-teal-600 font-bold text-lg">
                                            {expense.category.charAt(0)}
                                        </div>
                                        <div className="ml-4">
                                            <div className="text-sm font-medium text-gray-900">{expense.category}</div>
                                            <div className="text-sm text-gray-500">{expense.description}</div>
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-end">
                                        <div className="text-sm font-semibold text-gray-900">₹{expense.amount}</div>
                                        <div className="text-xs text-gray-400">{new Date(expense.date).toLocaleDateString()}</div>
                                    </div>
                                </div>
                            </li>
                        ))
                    )}
                </ul>
            </div>

        </div>
    );
};

export default Dashboard;
