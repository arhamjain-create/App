import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Target, Trash2, TrendingUp, AlertCircle } from 'lucide-react';

const BudgetGoals = ({ categories, budgetGoals, transactions, onSaveBudgetGoal, onDeleteBudgetGoal }) => {
  const [formData, setFormData] = useState({
    category_id: '',
    category_name: '',
    limit: '',
    period: 'monthly',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.category_id || !formData.limit) return;

    const success = await onSaveBudgetGoal({
      ...formData,
      limit: parseFloat(formData.limit),
    });

    if (success) {
      setFormData({
        category_id: '',
        category_name: '',
        limit: '',
        period: 'monthly',
      });
    }
  };

  const handleCategoryChange = (categoryId) => {
    const category = categories.find(c => c.id === categoryId);
    setFormData({
      ...formData,
      category_id: categoryId,
      category_name: category ? category.name : '',
    });
  };

  const calculateSpending = (categoryId, period) => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const filtered = transactions.filter(t => {
      if (t.category_id !== categoryId || t.type !== 'expense') return false;
      const transDate = new Date(t.date);
      
      if (period === 'monthly') {
        return transDate.getMonth() === currentMonth && transDate.getFullYear() === currentYear;
      } else {
        return transDate.getFullYear() === currentYear;
      }
    });

    return filtered.reduce((sum, t) => sum + t.amount, 0);
  };

  const expenseCategories = categories.filter(c => c.type === 'expense');

  return (
    <div className="space-y-6" data-testid="budget-goals">
      <div>
        <h2 className="text-2xl font-bold">Budget Goals</h2>
        <p className="text-muted-foreground mt-1">Set spending limits for your expense categories</p>
      </div>

      {/* Add Budget Goal Form */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Target className="h-5 w-5" />
          Set Budget Goal
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="goal-category">Category</Label>
              <Select value={formData.category_id} onValueChange={handleCategoryChange}>
                <SelectTrigger className="rounded-xl" data-testid="goal-category-select">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {expenseCategories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="goal-limit">Budget Limit</Label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-mono">$</span>
                <Input
                  id="goal-limit"
                  data-testid="goal-limit-input"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.limit}
                  onChange={(e) => setFormData({ ...formData, limit: e.target.value })}
                  className="pl-8 rounded-xl"
                  placeholder="0.00"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="goal-period">Period</Label>
              <Select value={formData.period} onValueChange={(val) => setFormData({ ...formData, period: val })}>
                <SelectTrigger className="rounded-xl" data-testid="goal-period-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button type="submit" data-testid="save-goal-btn" className="rounded-full">
            Save Budget Goal
          </Button>
        </form>
      </Card>

      {/* Budget Goals List */}
      <div className="space-y-4">
        {budgetGoals.length === 0 && (
          <Card className="p-12 text-center">
            <Target className="h-12 w-12 mx-auto mb-3 text-muted-foreground" />
            <p className="text-muted-foreground">No budget goals set yet</p>
          </Card>
        )}

        {budgetGoals.map((goal) => {
          const spent = calculateSpending(goal.category_id, goal.period);
          const percentage = (spent / goal.limit) * 100;
          const isOverBudget = spent > goal.limit;
          const isNearLimit = percentage >= 80 && !isOverBudget;

          return (
            <Card key={goal.id} className="p-6" data-testid={`budget-goal-${goal.id}`}>
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h4 className="text-lg font-semibold">{goal.category_name}</h4>
                      <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-muted text-muted-foreground">
                        {goal.period}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-number font-semibold text-lg">
                        ${spent.toFixed(2)}
                      </span>
                      <span className="text-muted-foreground">of</span>
                      <span className="font-number font-semibold text-lg">
                        ${goal.limit.toFixed(2)}
                      </span>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    data-testid={`delete-goal-${goal.id}-btn`}
                    onClick={() => onDeleteBudgetGoal(goal.id)}
                    className="hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                <div className="space-y-2">
                  <Progress 
                    value={Math.min(percentage, 100)} 
                    className="h-3"
                    data-testid={`budget-progress-${goal.id}`}
                  />
                  <div className="flex items-center justify-between text-sm">
                    <span className={`font-semibold ${
                      isOverBudget ? 'text-destructive' : isNearLimit ? 'text-orange-600' : 'text-emerald-600'
                    }`}>
                      {percentage.toFixed(1)}% used
                    </span>
                    {isOverBudget && (
                      <span className="flex items-center gap-1 text-destructive">
                        <AlertCircle className="h-4 w-4" />
                        Over budget by ${(spent - goal.limit).toFixed(2)}
                      </span>
                    )}
                    {isNearLimit && (
                      <span className="flex items-center gap-1 text-orange-600">
                        <AlertCircle className="h-4 w-4" />
                        Nearing limit
                      </span>
                    )}
                    {!isOverBudget && !isNearLimit && (
                      <span className="text-emerald-600">
                        ${(goal.limit - spent).toFixed(2)} remaining
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default BudgetGoals;