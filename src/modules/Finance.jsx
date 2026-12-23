import React, { useState, useMemo } from 'react';
import { useApp } from '../contexts/AppContext';
import { formatMoney } from '../utils/format';
import { Plus, Edit2, Trash2, TrendingUp, TrendingDown, Wallet, AlertTriangle } from 'lucide-react';
import Modal from '../components/Modal';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import { useToast } from '../components/ToastProvider';
import { useConfirm } from '../components/ConfirmProvider';

const expenseCategories = ['استضافة', 'دومين', 'اشتراكات برمجيات', 'تسويق', 'مقاولون خارجيون', 'أخرى'];
const revenueCategories = ['دفعات عميل', 'دفعات مشروع', 'عقود صيانة', 'أخرى'];

const PAYMENT_STATUS = {
  revenue: [
    { value: 'received', label: 'محصّلة (تم الاستلام)' },
    { value: 'pending', label: 'متوقعة (لم تُحصَّل)' },
  ],
  expense: [
    { value: 'paid', label: 'مدفوعة' },
    { value: 'pending', label: 'غير مدفوعة' },
  ],
};

export default function Finance() {
  const { state, dispatch } = useApp();
  const toast = useToast();
  const confirm = useConfirm();
  const [showForm, setShowForm] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const emptyRecord = {
    type: 'revenue', category: '', description: '', amount: 0,
    date: new Date().toISOString().split('T')[0], dueDate: '',
    paymentStatus: 'received', projectId: '', notes: '',
  };
  const [formData, setFormData] = useState(emptyRecord);

  const settings = state.settings || { currency: 'USD' };
  const currency = settings.currency || 'USD';
  const cur = (n) => formatMoney(n, currency);

  const records = state.financialRecords;
  const today = new Date().toISOString().split('T')[0];

  // Sums from ALL recorded records (backward compatible totals)
  const totalRevenue = records.filter(r => r.type === 'revenue').reduce((s, r) => s + (parseFloat(r.amount) || 0), 0);
  const totalExpenses = records.filter(r => r.type === 'expense').reduce((s, r) => s + (parseFloat(r.amount) || 0), 0);
  const netProfit = totalRevenue - totalExpenses;

  // Status-aware breakdown (records without a status are counted as "غير محدد")
  const revenueReceived = records.filter(r => r.type === 'revenue' && r.paymentStatus === 'received').reduce((s, r) => s + (parseFloat(r.amount) || 0), 0);
  const revenuePending = records.filter(r => r.type === 'revenue' && r.paymentStatus === 'pending').reduce((s, r) => s + (parseFloat(r.amount) || 0), 0);
  const revenueUnspecified = records.filter(r => r.type === 'revenue' && !r.paymentStatus).reduce((s, r) => s + (parseFloat(r.amount) || 0), 0);
  const expensesPaid = records.filter(r => r.type === 'expense' && r.paymentStatus === 'paid').reduce((s, r) => s + (parseFloat(r.amount) || 0), 0);
  const expensesUnpaid = records.filter(r => r.type === 'expense' && r.paymentStatus === 'pending').reduce((s, r) => s + (parseFloat(r.amount) || 0), 0);
  const overduePayments = records.filter(r =>
    r.paymentStatus === 'pending' && r.dueDate && r.dueDate < today && r.type === 'revenue',
  );

  // Simple cash-flow by month (only months that actually have dated records)
  const monthlyFlow = useMemo(() => {
    const map = new Map();
    records.forEach(r => {
      if (!r.date) return;
      const month = String(r.date).slice(0, 7);
      if (!map.has(month)) map.set(month, { month, revenue: 0, expense: 0 });
      const entry = map.get(month);
      const amount = parseFloat(r.amount) || 0;
      if (r.type === 'revenue') entry.revenue += amount;
      else entry.expense += amount;
    });
    return [...map.values()].sort((a, b) => b.month.localeCompare(a.month)).slice(0, 6);
  }, [records]);

  const handleSave = () => {
    if (!formData.description.trim()) { toast.warning('الوصف إجباري'); return; }
    if (editingRecord) {
      dispatch({ type: 'UPDATE_FINANCIAL_RECORD', payload: { ...editingRecord, ...formData } });
      toast.success('تم حفظ التعديلات');
    } else {
      dispatch({ type: 'ADD_FINANCIAL_RECORD', payload: formData });
      toast.success('تمت إضافة السجل');
    }
    setShowForm(false);
    setEditingRecord(null);
    setFormData(emptyRecord);
  };

  const handleDelete = async (record) => {
    const ok = await confirm({ message: `حذف السجل «${record.description}»؟`, confirmLabel: 'حذف', danger: true });
    if (!ok) return;
    dispatch({ type: 'DELETE_FINANCIAL_RECORD', payload: record.id });
    toast.success('تم الحذف');
  };

  const filtered = records
    .filter(r => {
      if (filterType !== 'all' && r.type !== filterType) return false;
      if (filterStatus === 'unspecified' && r.paymentStatus) return false;
      if (filterStatus !== 'all' && filterStatus !== 'unspecified' && r.paymentStatus !== filterStatus) return false;
      return true;
    })
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const statusOptions = filterType === 'revenue'
    ? [{ value: 'all', label: 'كل الحالات' }, ...PAYMENT_STATUS.revenue, { value: 'unspecified', label: 'غير محدد' }]
    : filterType === 'expense'
      ? [{ value: 'all', label: 'كل الحالات' }, ...PAYMENT_STATUS.expense, { value: 'unspecified', label: 'غير محدد' }]
      : [{ value: 'all', label: 'كل الحالات' }, { value: 'pending', label: 'مستحق/متوقع' }, { value: 'unspecified', label: 'غير محدد' }];

  return (
    <div className="fade-in">
      <PageHeader
        title="المالية والإيرادات"
        subtitle={`العملة: ${currency} — التسجيل يدوي، ولا يُخلط بين المتوقع والمُحصَّل`}
        actions={
          <button onClick={() => { setEditingRecord(null); setFormData(emptyRecord); setShowForm(true); }} className="btn btn-primary">
            <Plus size={16} /> سجل جديد
          </button>
        }
      />

      {/* Summary cards */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-4">
        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp size={18} className="text-green-500" />
            <span className="text-sm text-[var(--color-text-muted)]">إجمالي الإيرادات المسجلة</span>
          </div>
          <p className="text-xl font-bold text-green-600 tabular-nums">{cur(totalRevenue)}</p>
          <p className="text-xs text-[var(--color-text-muted)] mt-1">محصّل: {cur(revenueReceived)}</p>
        </div>
        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <TrendingDown size={18} className="text-red-500" />
            <span className="text-sm text-[var(--color-text-muted)]">إجمالي المصروفات</span>
          </div>
          <p className="text-xl font-bold text-red-600 tabular-nums">{cur(totalExpenses)}</p>
          <p className="text-xs text-[var(--color-text-muted)] mt-1">مدفوعة: {cur(expensesPaid)} — غير مدفوعة: {cur(expensesUnpaid)}</p>
        </div>
        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <Wallet size={18} className={netProfit >= 0 ? 'text-green-500' : 'text-red-500'} />
            <span className="text-sm text-[var(--color-text-muted)]">صافي الربح (مسجل)</span>
          </div>
          <p className={`text-xl font-bold tabular-nums ${netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>{cur(netProfit)}</p>
          <p className="text-xs text-[var(--color-text-muted)] mt-1">إيرادات − مصروفات</p>
        </div>
        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle size={18} className="text-amber-500" />
            <span className="text-sm text-[var(--color-text-muted)]">مستحقات متوقعة</span>
          </div>
          <p className="text-xl font-bold text-amber-600 tabular-nums">{cur(revenuePending)}</p>
          <p className="text-xs text-[var(--color-text-muted)] mt-1">
            {revenueUnspecified > 0 && `+ ${cur(revenueUnspecified)} بحالة غير محددة`}
            {overduePayments.length > 0 && ` — ${overduePayments.length} متأخرة`}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
        <div className="flex gap-2">
          <select value={filterType} onChange={e => { setFilterType(e.target.value); setFilterStatus('all'); }} className="w-auto" aria-label="فلتر النوع">
            <option value="all">الكل</option>
            <option value="expense">مصروفات</option>
            <option value="revenue">إيرادات</option>
          </select>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="w-auto" aria-label="فلتر حالة الدفع">
            {statusOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <button onClick={() => { setEditingRecord(null); setFormData(emptyRecord); setShowForm(true); }} className="btn btn-primary">
          <Plus size={16} /> سجل جديد
        </button>
      </div>

      {/* Records Table */}
      <div className="card overflow-x-auto">
        {filtered.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title={records.length === 0 ? 'لا توجد سجلات مالية' : 'لا سجلات مطابقة'}
            description={records.length === 0
              ? 'سجّل أول إيراد أو مصروف — الأرقام هنا تُحسب من سجلك الفعلي فقط، ولا يعرض النظام أي أرقام مُفترضة.'
              : 'جرّب تغيير الفلاتر.'}
            action={records.length === 0 ? { label: 'أول سجل', onClick: () => setShowForm(true), icon: Plus } : undefined}
          />
        ) : (
          <table>
            <thead>
              <tr>
                <th>النوع</th><th>الحالة</th><th>التصنيف</th><th>الوصف</th>
                <th>المبلغ</th><th>التاريخ</th><th>مستحق</th><th>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(r => {
                const isOverdue = r.paymentStatus === 'pending' && r.dueDate && r.dueDate < today;
                return (
                  <tr key={r.id}>
                    <td>
                      <span className={`badge ${r.type === 'revenue' ? 'badge-success' : 'badge-danger'}`}>
                        {r.type === 'revenue' ? 'إيراد' : 'مصروف'}
                      </span>
                    </td>
                    <td>
                      {r.paymentStatus ? (
                        <span className={`badge ${
                          r.paymentStatus === 'received' || r.paymentStatus === 'paid' ? 'badge-success'
                            : isOverdue ? 'badge-danger' : 'badge-warning'
                        }`}>
                          {PAYMENT_STATUS[r.type].find(p => p.value === r.paymentStatus)?.label || r.paymentStatus}
                        </span>
                      ) : (
                        <span className="badge badge-neutral">غير محدد</span>
                      )}
                    </td>
                    <td className="text-sm">{r.category || '-'}</td>
                    <td className="text-sm">{r.description}</td>
                    <td className={`font-medium tabular-nums ${r.type === 'revenue' ? 'text-green-600' : 'text-red-600'}`}>
                      {r.type === 'revenue' ? '+' : '-'}{cur(r.amount)}
                    </td>
                    <td className="text-sm whitespace-nowrap">{r.date}</td>
                    <td className={`text-sm whitespace-nowrap ${isOverdue ? 'text-red-600 font-medium' : ''}`}>
                      {r.dueDate || '-'}{isOverdue && ' ⚠'}
                    </td>
                    <td>
                      <div className="flex gap-1">
                        <button onClick={() => { setEditingRecord(r); setFormData({ ...emptyRecord, ...r }); setShowForm(true); }} className="btn btn-icon btn-secondary" aria-label="تعديل"><Edit2 size={14} /></button>
                        <button onClick={() => handleDelete(r)} className="btn btn-icon btn-secondary text-red-600" aria-label="حذف"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Monthly cash-flow */}
      {monthlyFlow.length > 0 && (
        <div className="card mt-6">
          <h2 className="section-card-title">التدفق الشهري (آخر {monthlyFlow.length} شهر بسجلات)</h2>
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr><th>الشهر</th><th>إيرادات</th><th>مصروفات</th><th>الصافي</th></tr>
              </thead>
              <tbody>
                {monthlyFlow.map(m => (
                  <tr key={m.month}>
                    <td className="font-medium">{m.month}</td>
                    <td className="text-green-600 tabular-nums">{cur(m.revenue)}</td>
                    <td className="text-red-600 tabular-nums">{cur(m.expense)}</td>
                    <td className={`font-bold tabular-nums ${m.revenue - m.expense >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {cur(m.revenue - m.expense)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="form-hint mt-2">محسوبة من تواريخ سجلك الفعلي — الشهور بلا سجلات لا تظهر.</p>
        </div>
      )}

      {/* Distribution Principles */}
      <div className="card mt-6 bg-blue-50 border-blue-200">
        <h2 className="card-title text-blue-900 mb-2">مبادئ توزيع الإيرادات</h2>
        <div className="text-sm text-blue-700 space-y-1">
          <p>1. المصروفات المباشرة للمشروع</p>
          <p>2. احتياطيات تشغيل الاستوديو</p>
          <p>3. تعويض المساهمين الفعليين في المشروع</p>
          <p>4. ملكية العمل طويلة المدى</p>
        </div>
        <p className="text-xs text-blue-600 mt-2">لا توجد نسبة توزيع ثابتة — يجب تحديد النموذج المتفق عليه بين الأعضاء.</p>
      </div>

      {/* Form Modal */}
      <Modal isOpen={showForm} onClose={() => { setShowForm(false); setEditingRecord(null); }} title={editingRecord ? 'تعديل السجل' : 'سجل مالي جديد'} size="lg">
        <div className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="form-label" htmlFor="f-type">النوع</label>
              <select id="f-type" value={formData.type} onChange={e => setFormData({
                ...formData,
                type: e.target.value,
                paymentStatus: e.target.value === 'revenue' ? 'received' : 'paid',
              })}>
                <option value="revenue">إيراد</option>
                <option value="expense">مصروف</option>
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="f-category">التصنيف</label>
              <select id="f-category" value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })}>
                <option value="">اختر</option>
                {(formData.type === 'expense' ? expenseCategories : revenueCategories).map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="f-amount">المبلغ ({currency})</label>
              <input id="f-amount" type="number" step="0.01" min="0" value={formData.amount} onChange={e => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })} />
            </div>
            <div>
              <label className="form-label" htmlFor="f-status">حالة الدفع</label>
              <select id="f-status" value={formData.paymentStatus || 'received'} onChange={e => setFormData({ ...formData, paymentStatus: e.target.value })}>
                {PAYMENT_STATUS[formData.type].map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="f-date">التاريخ</label>
              <input id="f-date" type="date" value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="f-due">تاريخ الاستحقاق (للمستحقات)</label>
              <input id="f-due" type="date" value={formData.dueDate || ''} onChange={e => setFormData({ ...formData, dueDate: e.target.value })} />
              <p className="form-hint">يُستخدم لتنبيهات المدفوعات المتأخرة.</p>
            </div>
          </div>
          <div>
            <label className="form-label" htmlFor="f-desc">الوصف *</label>
            <input id="f-desc" type="text" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} placeholder="مثال: دفعة مشروع X — المرحلة الأولى" />
          </div>
          <div>
            <label className="form-label" htmlFor="f-notes">ملاحظات</label>
            <textarea id="f-notes" rows={2} value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} />
          </div>
          <p className="form-hint">
            إيراد «متوقع» لا يُحتسب كمال مُحصَّل في ملخص المحصّل — يظهر في بطاقة المستحقات منفصلاً.
          </p>
          <div className="flex gap-2">
            <button onClick={handleSave} className="btn btn-primary">حفظ</button>
            <button onClick={() => { setShowForm(false); setEditingRecord(null); }} className="btn btn-secondary">إلغاء</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
