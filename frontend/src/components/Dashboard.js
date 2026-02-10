import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Wallet, TrendingUp, TrendingDown, Download, Trash2, Calendar } from 'lucide-react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = ({ transactions, categories, budgetGoals, dateRange, setDateRange, onDeleteTransaction, onExport }) => {
  const [summary, setSummary] = useState({ total_income: 0, total_expense: 0, balance: 0, category_breakdown: {} });
  const [filteredTransactions, setFilteredTransactions] = useState(transactions);

  useEffect(() => {
    fetchSummary();
  }, [dateRange]);

  useEffect(() => {
    filterTransactions();
  }, [transactions, dateRange]);

  const fetchSummary = async () => {
    try {
      const params = dateRange.start && dateRange.end
        ? `?start_date=${dateRange.start}&end_date=${dateRange.end}`
        : '';
      const response = await axios.get(`${API}/summary${params}`);
      setSummary(response.data);
    } catch (error) {
      console.error('Summary error:', error);
    }
  };

  const filterTransactions = () => {
    if (!dateRange.start || !dateRange.end) {
      setFilteredTransactions(transactions);
      return;
    }
    const filtered = transactions.filter(
      t => t.date >= dateRange.start && t.date <= dateRange.end
    );
    setFilteredTransactions(filtered);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const summaryCards = [
    {
      title: 'Balance',
      amount: summary.balance,
      icon: Wallet,
      bgClass: 'bg-indigo-50',
      textClass: 'text-indigo-700',
      iconClass: 'text-indigo-600',
    },
    {
      title: 'Income',
      amount: summary.total_income,
      icon: TrendingUp,
      bgClass: 'bg-emerald-50',
      textClass: 'text-emerald-700',
      iconClass: 'text-emerald-600',
    },
    {
      title: 'Expenses',
      amount: summary.total_expense,
      icon: TrendingDown,
      bgClass: 'bg-rose-50',
      textClass: 'text-rose-700',
      iconClass: 'text-rose-600',
    },
  ];

  // Prepare chart data
  const categoryData = Object.entries(summary.category_breakdown).map(([name, data]) => ({
    name,
    amount: data.income || data.expense,
    type: data.type
  }));

  const pieData = categoryData.filter(d => d.type === 'expense');
  
  const monthlyData = filteredTransactions.reduce((acc, trans) => {
    const month = trans.date.substring(0, 7);
    if (!acc[month]) {
      acc[month] = { month, income: 0, expense: 0 };
    }
    acc[month][trans.type] += trans.amount;
    return acc;
  }, {});
  const monthlyChartData = Object.values(monthlyData).sort((a, b) => a.month.localeCompare(b.month));

  const COLORS = ['#EF4444', '#F97316', '#F59E0B', '#84CC16', '#10B981', '#14B8A6', '#06B6D4', '#3B82F6', '#6366F1', '#8B5CF6'];

  return (
    <div className="space-y-6 md:space-y-8" data-testid="dashboard">
      {/* Date Range Filter */}
      <Card className="p-6">
        <div className="flex flex-col md:flex-row md:items-end gap-4">
          <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-2 block">
                <Calendar className="inline h-4 w-4 mr-1" />
                Start Date
              </label>
              <Input
                type="date"
                data-testid="date-start-input"
                value={dateRange.start}
                onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                className="rounded-xl"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-2 block">
                <Calendar className="inline h-4 w-4 mr-1" />
                End Date
              </label>
              <Input
                type="date"
                data-testid="date-end-input"
                value={dateRange.end}
                onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                className="rounded-xl"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              data-testid="clear-filter-btn"
              onClick={() => setDateRange({ start: '', end: '' })}
              className="rounded-full"
            >
              Clear Filter
            </Button>
            <Button
              data-testid="export-csv-btn"
              onClick={onExport}
              className="rounded-full"
            >
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </div>
        </div>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
        {summaryCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <Card key={index} className={`p-6 ${card.bgClass} border-none shadow-sm hover:shadow-md transition-shadow`} data-testid={`summary-card-${card.title.toLowerCase()}`}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-2">{card.title}</p>
                  <p className={`text-3xl md:text-4xl font-bold font-number ${card.textClass}`}>
                    {formatCurrency(card.amount)}
                  </p>
                </div>
                <div className={`p-3 rounded-2xl bg-white/50`}>
                  <Icon className={`h-6 w-6 ${card.iconClass}`} />
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Trend */}
        <Card className="p-6">
          <h3 className="text-xl font-semibold mb-4">Monthly Trend</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={monthlyChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="income" stroke="#10B981" strokeWidth={2} name="Income" />
              <Line type="monotone" dataKey="expense" stroke="#EF4444" strokeWidth={2} name="Expense" />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        {/* Category Breakdown */}
        <Card className="p-6">
          <h3 className="text-xl font-semibold mb-4">Expense by Category</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="amount"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </Card>

        {/* Category Comparison */}
        <Card className="p-6 lg:col-span-2">
          <h3 className="text-xl font-semibold mb-4">Category Comparison</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={categoryData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} angle={-45} textAnchor="end" height={100} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="amount" fill="#4F46E5" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Recent Transactions */}
      <Card className="p-6">
        <h3 className="text-xl font-semibold mb-4">Recent Transactions</h3>
        <div className="space-y-3">
          {filteredTransactions.slice(0, 10).map((trans) => (
            <div
              key={trans.id}
              data-testid={`transaction-item-${trans.id}`}
              className="flex items-center justify-between p-4 bg-muted/30 rounded-xl hover:bg-muted/50 transition-colors"
            >
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <div className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                    trans.type === 'income' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                  }`}>
                    {trans.type}
                  </div>
                  <span className="font-medium">{trans.category_name}</span>
                </div>
                {trans.description && (
                  <p className="text-sm text-muted-foreground mt-1">{trans.description}</p>
                )}
              </div>
              <div className="text-right flex items-center gap-4">
                <div>
                  <p className={`font-number font-semibold text-lg ${
                    trans.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                  }`}>
                    {trans.type === 'income' ? '+' : '-'}{formatCurrency(trans.amount)}
                  </p>
                  <p className="text-sm text-muted-foreground">{trans.date}</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  data-testid={`delete-transaction-${trans.id}-btn`}
                  onClick={() => onDeleteTransaction(trans.id)}
                  className="hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
          {filteredTransactions.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <p>No transactions found</p>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};

export default Dashboard;