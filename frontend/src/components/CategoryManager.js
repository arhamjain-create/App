import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Trash2, Tag } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const CategoryManager = ({ categories, onAddCategory, onDeleteCategory }) => {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    type: 'expense',
    color: '#EF4444',
    icon: 'Tag',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const success = await onAddCategory(formData);
    if (success) {
      setFormData({
        name: '',
        type: 'expense',
        color: '#EF4444',
        icon: 'Tag',
      });
      setShowForm(false);
    }
  };

  const colorOptions = [
    { value: '#EF4444', label: 'Red' },
    { value: '#F97316', label: 'Orange' },
    { value: '#F59E0B', label: 'Amber' },
    { value: '#84CC16', label: 'Lime' },
    { value: '#10B981', label: 'Emerald' },
    { value: '#14B8A6', label: 'Teal' },
    { value: '#06B6D4', label: 'Cyan' },
    { value: '#3B82F6', label: 'Blue' },
    { value: '#6366F1', label: 'Indigo' },
    { value: '#8B5CF6', label: 'Violet' },
    { value: '#EC4899', label: 'Pink' },
  ];

  const incomeCategories = categories.filter(c => c.type === 'income');
  const expenseCategories = categories.filter(c => c.type === 'expense');

  return (
    <div className="space-y-6" data-testid="category-manager">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Manage Categories</h2>
          <p className="text-muted-foreground mt-1">Organize your transactions</p>
        </div>
        <Button
          onClick={() => setShowForm(!showForm)}
          data-testid="toggle-category-form-btn"
          className="rounded-full"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Category
        </Button>
      </div>

      {/* Add Category Form */}
      {showForm && (
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">New Category</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="cat-name">Category Name</Label>
                <Input
                  id="cat-name"
                  data-testid="category-name-input"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Groceries"
                  className="rounded-xl"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="cat-type">Type</Label>
                <Select value={formData.type} onValueChange={(val) => setFormData({ ...formData, type: val })}>
                  <SelectTrigger className="rounded-xl" data-testid="category-type-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="income">Income</SelectItem>
                    <SelectItem value="expense">Expense</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="cat-color">Color</Label>
                <Select value={formData.color} onValueChange={(val) => setFormData({ ...formData, color: val })}>
                  <SelectTrigger className="rounded-xl" data-testid="category-color-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {colorOptions.map((color) => (
                      <SelectItem key={color.value} value={color.value}>
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded" style={{ backgroundColor: color.value }} />
                          {color.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="cat-icon">Icon Name</Label>
                <Input
                  id="cat-icon"
                  data-testid="category-icon-input"
                  value={formData.icon}
                  onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                  placeholder="e.g., ShoppingCart"
                  className="rounded-xl"
                  required
                />
              </div>
            </div>

            <div className="flex gap-2">
              <Button type="submit" data-testid="save-category-btn" className="rounded-full">
                Save Category
              </Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)} className="rounded-full">
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Income Categories */}
      <div>
        <h3 className="text-lg font-semibold mb-3 text-emerald-700">Income Categories</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {incomeCategories.map((cat) => (
            <Card key={cat.id} className="p-4" data-testid={`category-card-${cat.id}`}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: cat.color + '20' }}
                  >
                    <Tag className="h-5 w-5" style={{ color: cat.color }} />
                  </div>
                  <div>
                    <p className="font-semibold">{cat.name}</p>
                    <p className="text-xs text-muted-foreground">{cat.is_custom ? 'Custom' : 'Default'}</p>
                  </div>
                </div>
                {cat.is_custom && (
                  <Button
                    variant="ghost"
                    size="icon"
                    data-testid={`delete-category-${cat.id}-btn`}
                    onClick={() => onDeleteCategory(cat.id)}
                    className="hover:bg-destructive/10 hover:text-destructive h-8 w-8"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Expense Categories */}
      <div>
        <h3 className="text-lg font-semibold mb-3 text-rose-700">Expense Categories</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {expenseCategories.map((cat) => (
            <Card key={cat.id} className="p-4" data-testid={`category-card-${cat.id}`}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: cat.color + '20' }}
                  >
                    <Tag className="h-5 w-5" style={{ color: cat.color }} />
                  </div>
                  <div>
                    <p className="font-semibold">{cat.name}</p>
                    <p className="text-xs text-muted-foreground">{cat.is_custom ? 'Custom' : 'Default'}</p>
                  </div>
                </div>
                {cat.is_custom && (
                  <Button
                    variant="ghost"
                    size="icon"
                    data-testid={`delete-category-${cat.id}-btn`}
                    onClick={() => onDeleteCategory(cat.id)}
                    className="hover:bg-destructive/10 hover:text-destructive h-8 w-8"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CategoryManager;