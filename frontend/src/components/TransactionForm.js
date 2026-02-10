import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus } from 'lucide-react';

const TransactionForm = ({ categories, onAddTransaction }) => {
  const [formData, setFormData] = useState({
    type: 'expense',
    amount: '',
    category_id: '',
    category_name: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.amount || !formData.category_id) {
      return;
    }

    const success = await onAddTransaction({
      ...formData,
      amount: parseFloat(formData.amount),
    });

    if (success) {
      setFormData({
        type: 'expense',
        amount: '',
        category_id: '',
        category_name: '',
        description: '',
        date: new Date().toISOString().split('T')[0],
      });
    }
  };

  const filteredCategories = categories.filter(cat => cat.type === formData.type);

  const handleCategoryChange = (categoryId) => {
    const category = categories.find(c => c.id === categoryId);
    setFormData({
      ...formData,
      category_id: categoryId,
      category_name: category ? category.name : '',
    });
  };

  return (
    <div className="max-w-2xl mx-auto">
      <Card className="p-8">
        <div className="mb-6">
          <h2 className="text-2xl font-bold mb-2">Add Transaction</h2>
          <p className="text-muted-foreground">Record your income or expense</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Transaction Type */}
          <div className="space-y-2">
            <Label>Transaction Type</Label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                data-testid="type-income-btn"
                onClick={() => setFormData({ ...formData, type: 'income', category_id: '', category_name: '' })}
                className={`p-4 rounded-xl border-2 font-medium transition-all ${
                  formData.type === 'income'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                    : 'border-border hover:border-emerald-200'
                }`}
              >
                Income
              </button>
              <button
                type="button"
                data-testid="type-expense-btn"
                onClick={() => setFormData({ ...formData, type: 'expense', category_id: '', category_name: '' })}
                className={`p-4 rounded-xl border-2 font-medium transition-all ${
                  formData.type === 'expense'
                    ? 'border-rose-500 bg-rose-50 text-rose-700'
                    : 'border-border hover:border-rose-200'
                }`}
              >
                Expense
              </button>
            </div>
          </div>

          {/* Amount */}
          <div className="space-y-2">
            <Label htmlFor="amount">Amount</Label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-mono">$</span>
              <Input
                id="amount"
                data-testid="amount-input"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                className="pl-8 text-lg font-number rounded-xl h-12"
                required
              />
            </div>
          </div>

          {/* Category */}
          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Select value={formData.category_id} onValueChange={handleCategoryChange} required>
              <SelectTrigger className="rounded-xl h-12" data-testid="category-select">
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                {filteredCategories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id} data-testid={`category-option-${cat.id}`}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Date */}
          <div className="space-y-2">
            <Label htmlFor="date">Date</Label>
            <Input
              id="date"
              data-testid="transaction-date-input"
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="rounded-xl h-12"
              required
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description (Optional)</Label>
            <Textarea
              id="description"
              data-testid="description-input"
              placeholder="Add notes about this transaction..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="rounded-xl resize-none"
              rows={3}
            />
          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            data-testid="add-transaction-btn"
            className="w-full rounded-full h-12 text-base font-semibold"
            size="lg"
          >
            <Plus className="h-5 w-5 mr-2" />
            Add Transaction
          </Button>
        </form>
      </Card>
    </div>
  );
};

export default TransactionForm;