import { useState, useEffect } from 'react';
import api from '../api/axios';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid } from 'recharts';
import { Loader2 } from 'lucide-react';

const Stats = () => {
    const [period, setPeriod] = useState('month');
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    const periods = [
        { label: 'Today', value: 'today' },
        { label: 'This Week', value: 'week' },
        { label: 'This Month', value: 'month' },
        { label: 'Last 3 Months', value: 'last3months' },
        { label: 'Last 6 Months', value: 'last6months' },
        { label: 'This Year', value: 'year' },
        { label: 'Last 2 Years', value: 'last2years' },
    ];

    const COLORS = ['#0d9488', '#0f766e', '#115e59', '#134e4a', '#2dd4bf', '#5eead4', '#99f6e4', '#ccfbf1'];

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const res = await api.get(`/expenses/stats?period=${period}`);
                setData(res.data);
            } catch (error) {
                console.error("Error fetching stats", error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [period]);

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-center bg-white p-4 rounded-lg shadow-sm">
                <h1 className="text-2xl font-bold text-gray-900 mb-4 sm:mb-0">Analytics</h1>
                <div className="flex  overflow-x-auto space-x-1 p-1 bg-gray-100 rounded-lg max-w-full">
                    {periods.map((p) => (
                        <button
                            key={p.value}
                            onClick={() => setPeriod(p.value)}
                            className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md whitespace-nowrap transition-all ${period === p.value
                                ? 'bg-white text-teal-700 shadow-sm'
                                : 'text-gray-500 hover:text-gray-700'
                                }`}
                        >
                            {p.label}
                        </button>
                    ))}
                </div>
            </div>

            {loading ? (
                <div className="flex justify-center py-20">
                    <Loader2 className="w-10 h-10 text-teal-500 animate-spin" />
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Summary Cards */}
                    <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="bg-gradient-to-br from-teal-500 to-indigo-600 rounded-lg p-6 text-white shadow-lg">
                            <h3 className="text-teal-100 font-medium pb-2">Total Spent</h3>
                            <p className="text-4xl font-bold">₹{data?.totalSpent?.toLocaleString() || 0}</p>
                        </div>
                        <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-100 flex flex-col justify-center">
                            <h3 className="text-gray-500 font-medium">Total Transactions</h3>
                            <p className="text-3xl font-bold text-gray-900">{data?.transactionCount || 0}</p>
                        </div>
                    </div>

                    {/* Category Pie Chart */}
                    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 min-h-[400px]">
                        <h3 className="text-lg font-medium text-gray-900 mb-4">Expense by Category</h3>
                        {data?.categoryBreakdown?.length > 0 ? (
                            <ResponsiveContainer width="100%" height={300}>
                                <PieChart>
                                    <Pie
                                        data={data.categoryBreakdown}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={100}
                                        paddingAngle={5}
                                        dataKey="total"
                                        nameKey="_id"
                                    >
                                        {data.categoryBreakdown.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip formatter={(value) => `₹${value}`} />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex items-center justify-center h-full text-gray-400">No data available</div>
                        )}
                    </div>

                    {/* Daily Bar Chart */}
                    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 min-h-[400px]">
                        <h3 className="text-lg font-medium text-gray-900 mb-4">Spending Trend</h3>
                        {data?.dailyStats?.length > 0 ? (
                            <ResponsiveContainer width="100%" height={300}>
                                <BarChart data={data.dailyStats}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                    <XAxis
                                        dataKey="_id"
                                        tickFormatter={(str) => {
                                            // format based on period length
                                            const date = new Date(str);
                                            return `${date.getDate()}/${date.getMonth() + 1}`;
                                        }}
                                        tick={{ fontSize: 12 }}
                                    />
                                    <YAxis tickFormatter={(val) => `₹${val}`} tick={{ fontSize: 12 }} />
                                    <Tooltip
                                        cursor={{ fill: '#f0fdfa' }}
                                        formatter={(value) => [`₹${value}`, 'Amount']}
                                        labelFormatter={(label) => new Date(label).toLocaleDateString()}
                                    />
                                    <Bar dataKey="total" fill="#6366f1" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex items-center justify-center h-full text-gray-400">No data available</div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default Stats;
