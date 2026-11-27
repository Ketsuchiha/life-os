import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { BudgetTransaction } from '../../types/lifeos';
import { formatReadableDate } from '../../utils/dates';

interface BudgetWidgetProps {
  monthlyLimit: number;
  transactions: BudgetTransaction[];
  onAddTransaction: (label: string, category: string, amount: number) => void;
  onDeleteTransaction: (id: string) => void;
  onUpdateLimit: (limit: number) => void;
}

export function BudgetWidget({
  monthlyLimit,
  transactions,
  onAddTransaction,
  onDeleteTransaction,
  onUpdateLimit,
}: BudgetWidgetProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [editingLimit, setEditingLimit] = useState(false);
  const [limitDraft, setLimitDraft] = useState(String(monthlyLimit));
  const [label, setLabel] = useState('');
  const [category, setCategory] = useState('Food');
  const [amount, setAmount] = useState('');

  const totalSpent = transactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0);
  const remaining = Math.max(0, monthlyLimit - totalSpent);
  const pct = Math.min(100, Math.round((totalSpent / Math.max(1, monthlyLimit)) * 100));

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!label.trim() || !Number.isFinite(num) || num <= 0) return;
    onAddTransaction(label, category, num);
    setLabel('');
    setAmount('');
    setShowAdd(false);
  };

  const handleLimitSave = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(limitDraft);
    if (Number.isFinite(num) && num > 0) {
      onUpdateLimit(num);
    }
    setEditingLimit(false);
  };

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="text-xs" style={{ color: 'var(--los-text-muted)' }}>
            Remaining this month
          </div>
          <div
            className="font-mono-tabular text-2xl font-semibold tracking-tight mt-0.5"
            style={{ color: 'var(--los-text)' }}
          >
            ₱{remaining.toLocaleString()}
          </div>
        </div>

        <div className="text-right">
          {editingLimit ? (
            <form onSubmit={handleLimitSave} className="flex items-center gap-1.5">
              <input
                type="number"
                min={1}
                value={limitDraft}
                onChange={(e) => setLimitDraft(e.target.value)}
                aria-label="Monthly budget target"
                className="los-input w-24 px-2 py-1 text-xs font-mono-tabular"
                autoFocus
              />
              <button
                type="submit"
                className="px-2 py-1 text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--los-accent)',
                  color: 'var(--los-accent-fg)',
                  borderRadius: 'var(--los-radius-sm)',
                }}
              >
                Save
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setLimitDraft(monthlyLimit > 0 ? String(monthlyLimit) : '');
                setEditingLimit(true);
              }}
              className="text-xs font-mono-tabular hover:underline underline-offset-4 cursor-pointer"
              style={{ color: monthlyLimit > 0 ? 'var(--los-text-muted)' : 'var(--los-accent)' }}
            >
              {monthlyLimit > 0
                ? `₱${totalSpent.toLocaleString()} of ₱${monthlyLimit.toLocaleString()} (${pct}%)`
                : 'Set monthly limit'}
            </button>
          )}
        </div>
      </div>

      <div
        className="w-full h-1.5 overflow-hidden"
        style={{ backgroundColor: 'var(--los-surface-muted)', borderRadius: '999px' }}
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full transition-all duration-300"
          style={{
            width: `${pct}%`,
            backgroundColor: pct > 90 ? '#DC2626' : 'var(--los-accent)',
          }}
        />
      </div>

      <div className="flex items-center justify-between pt-1">
        <span className="text-xs font-medium" style={{ color: 'var(--los-text-muted)' }}>
          Recent expenses
        </span>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-medium hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          style={{ color: 'var(--los-accent)' }}
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{showAdd ? 'Cancel' : 'Log expense'}</span>
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="grid grid-cols-12 gap-2">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Description..."
            aria-label="Expense description"
            className="los-input col-span-5 px-2.5 py-1.5 text-xs"
            autoFocus
          />
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category"
            aria-label="Expense category"
            className="los-input col-span-3 px-2 py-1.5 text-xs"
          />
          <input
            type="number"
            min={1}
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="₱0"
            aria-label="Expense amount"
            className="los-input col-span-2 px-2 py-1.5 text-xs font-mono-tabular"
          />
          <button
            type="submit"
            className="col-span-2 px-2 py-1.5 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--los-accent)',
              color: 'var(--los-accent-fg)',
              borderRadius: 'var(--los-radius-sm)',
            }}
          >
            Add
          </button>
        </form>
      )}

      {transactions.length === 0 ? (
        <div className="py-5 text-center text-xs" style={{ color: 'var(--los-text-muted)' }}>
          No expenses logged yet. Click &ldquo;Log expense&rdquo; above to track spending.
        </div>
      ) : (
        <ul className="divide-y" style={{ borderColor: 'var(--los-border)' }}>
          {transactions.slice(0, 4).map((tx) => (
            <li
              key={tx.id}
              className="group flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0 text-sm"
              style={{ borderColor: 'var(--los-border)' }}
            >
              <div className="min-w-0">
                <div className="truncate font-medium" style={{ color: 'var(--los-text)' }}>
                  {tx.label}
                </div>
                <div className="text-xs" style={{ color: 'var(--los-text-muted)' }}>
                  {tx.category} · <span className="font-mono-tabular">{formatReadableDate(tx.date)}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono-tabular text-sm font-medium" style={{ color: 'var(--los-text)' }}>
                  -₱{tx.amount.toLocaleString()}
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteTransaction(tx.id)}
                  aria-label={`Delete ${tx.label}`}
                  className="p-1 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                  style={{ color: 'var(--los-text-muted)' }}
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
