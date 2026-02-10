import { useState, useEffect } from 'react';
import '@/App.css';
import axios from 'axios';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import Dashboard from '@/components/Dashboard';
import TransactionForm from '@/components/TransactionForm';
import CategoryManager from '@/components/CategoryManager';
import BudgetGoals from '@/components/BudgetGoals';
import { Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [budgetGoals, setBudgetGoals] = useState([]);
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      await axios.post(`${API}/init`);
      await fetchData();
    } catch (error) {
      console.error('Initialization error:', error);
      toast.error('Failed to initialize app');
    } finally {
      setLoading(false);
    }
  };

  const fetchData = async () => {
    try {
      const [transRes, catRes, goalRes] = await Promise.all([
        axios.get(`${API}/transactions`),
        axios.get(`${API}/categories`),
        axios.get(`${API}/budget-goals`)
      ]);
      setTransactions(transRes.data);
      setCategories(catRes.data);
      setBudgetGoals(goalRes.data);
    } catch (error) {
      console.error('Fetch error:', error);
      toast.error('Failed to load data');
    }
  };

  const addTransaction = async (transaction) => {
    try {
      const response = await axios.post(`${API}/transactions`, transaction);
      setTransactions([response.data, ...transactions]);
      toast.success('Transaction added successfully');
      return true;
    } catch (error) {
      console.error('Add transaction error:', error);
      toast.error('Failed to add transaction');
      return false;
    }
  };

  const deleteTransaction = async (id) => {
    try {
      await axios.delete(`${API}/transactions/${id}`);
      setTransactions(transactions.filter(t => t.id !== id));
      toast.success('Transaction deleted');
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Failed to delete transaction');
    }
  };

  const addCategory = async (category) => {
    try {
      const response = await axios.post(`${API}/categories`, category);
      setCategories([...categories, response.data]);
      toast.success('Category added successfully');
      return true;
    } catch (error) {
      console.error('Add category error:', error);
      toast.error('Failed to add category');
      return false;
    }
  };

  const deleteCategory = async (id) => {
    try {
      await axios.delete(`${API}/categories/${id}`);
      setCategories(categories.filter(c => c.id !== id));
      toast.success('Category deleted');
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Failed to delete category');
    }
  };

  const saveBudgetGoal = async (goal) => {
    try {
      const response = await axios.post(`${API}/budget-goals`, goal);
      const existingIndex = budgetGoals.findIndex(
        g => g.category_id === goal.category_id && g.period === goal.period
      );
      if (existingIndex >= 0) {
        const updated = [...budgetGoals];
        updated[existingIndex] = response.data;
        setBudgetGoals(updated);
      } else {
        setBudgetGoals([...budgetGoals, response.data]);
      }
      toast.success('Budget goal saved');
      return true;
    } catch (error) {
      console.error('Save goal error:', error);
      toast.error('Failed to save budget goal');
      return false;
    }
  };

  const deleteBudgetGoal = async (id) => {
    try {
      await axios.delete(`${API}/budget-goals/${id}`);
      setBudgetGoals(budgetGoals.filter(g => g.id !== id));
      toast.success('Budget goal deleted');
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Failed to delete budget goal');
    }
  };

  const exportToCSV = async () => {
    try {
      const params = dateRange.start && dateRange.end 
        ? `?start_date=${dateRange.start}&end_date=${dateRange.end}`
        : '';
      const response = await axios.get(`${API}/export/csv${params}`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'budget_export.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Data exported successfully');
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Failed to export data');
    }
  };

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: 'LayoutDashboard' },
    { id: 'transactions', label: 'Add Transaction', icon: 'Plus' },
    { id: 'categories', label: 'Categories', icon: 'Tag' },
    { id: 'budget', label: 'Budget Goals', icon: 'Target' },
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading your budget planner...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="App min-h-screen">
      <Toaster position="top-right" richColors />
      
      {/* Header */}
      <header className="bg-card border-b border-border/60 sticky top-0 z-50 backdrop-blur-sm bg-card/95">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight font-heading">Budget Planner</h1>
              <p className="text-sm text-muted-foreground mt-1">Track your finances with ease</p>
            </div>
            
            {/* Desktop Navigation */}
            <nav className="hidden md:flex gap-2">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  data-testid={`nav-${tab.id}-btn`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                    activeTab === tab.id
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
            
            {/* Mobile Menu Button */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              data-testid="mobile-menu-btn"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
          
          {/* Mobile Navigation */}
          {mobileMenuOpen && (
            <nav className="md:hidden mt-4 pb-2 flex flex-col gap-2">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  data-testid={`mobile-nav-${tab.id}-btn`}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-all text-left ${
                    activeTab === tab.id
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 md:px-8 py-6 md:py-8">
        {activeTab === 'dashboard' && (
          <Dashboard
            transactions={transactions}
            categories={categories}
            budgetGoals={budgetGoals}
            dateRange={dateRange}
            setDateRange={setDateRange}
            onDeleteTransaction={deleteTransaction}
            onExport={exportToCSV}
          />
        )}
        
        {activeTab === 'transactions' && (
          <TransactionForm
            categories={categories}
            onAddTransaction={addTransaction}
          />
        )}
        
        {activeTab === 'categories' && (
          <CategoryManager
            categories={categories}
            onAddCategory={addCategory}
            onDeleteCategory={deleteCategory}
          />
        )}
        
        {activeTab === 'budget' && (
          <BudgetGoals
            categories={categories}
            budgetGoals={budgetGoals}
            transactions={transactions}
            onSaveBudgetGoal={saveBudgetGoal}
            onDeleteBudgetGoal={deleteBudgetGoal}
          />
        )}
      </main>
    </div>
  );
}

export default App;