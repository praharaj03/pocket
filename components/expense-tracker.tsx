'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  ChevronDown,
  CircleDollarSign,
  Download,
  LayoutDashboard,
  Menu,
  MoreHorizontal,
  Plus,
  Search,
  Settings2,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  Wallet,
  X,
} from 'lucide-react'
import { format, isSameDay, isSameMonth, isSameYear, parseISO, startOfMonth, subMonths } from 'date-fns'

type Expense = { id: string; title: string; amount: number; date: string; category: string; notes?: string }
const categories = ['Food', 'Transport', 'Shopping', 'Entertainment', 'Bills', 'Health', 'Other']
const chartColors = ['#ff7a18', '#ffab66', '#d75d0b', '#8e3f0b', '#f7c49c', '#a48b7b']
const money = (value: number) => `₹${Math.round(value).toLocaleString('en-IN')}`
const today = () => format(new Date(), 'yyyy-MM-dd')

export default function ExpenseTracker({ section = 'Overview' }: { section?: string }) {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [hydrated, setHydrated] = useState(false)
  const [active, setActive] = useState(section)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Expense | null>(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All time')
  const [categoryFilter, setCategoryFilter] = useState('All categories')
  const [form, setForm] = useState({ title: '', amount: '', date: today(), category: 'Food', notes: '' })

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('pocket-expenses-v2')
      setExpenses(saved ? JSON.parse(saved) : [])
    } catch { setExpenses([]) }
    setHydrated(true)
  }, [])
  useEffect(() => { if (hydrated) window.localStorage.setItem('pocket-expenses-v2', JSON.stringify(expenses)) }, [expenses, hydrated])

  const filtered = useMemo(() => expenses.filter((expense) => {
    const matchesQuery = expense.title.toLowerCase().includes(query.toLowerCase())
    const date = parseISO(expense.date)
    const now = new Date()
    const matchesTime = filter === 'All time' || (filter === 'This month' && isSameMonth(date, now)) || (filter === 'This year' && isSameYear(date, now))
    const matchesCategory = categoryFilter === 'All categories' || expense.category === categoryFilter
    return matchesQuery && matchesTime && matchesCategory
  }).sort((a, b) => b.date.localeCompare(a.date)), [expenses, query, filter, categoryFilter])

  const total = filtered.reduce((sum, expense) => sum + expense.amount, 0)
  const monthTotal = expenses.filter((e) => isSameMonth(parseISO(e.date), new Date())).reduce((s, e) => s + e.amount, 0)
  const yearTotal = expenses.filter((e) => isSameYear(parseISO(e.date), new Date())).reduce((s, e) => s + e.amount, 0)
  const dailyAverage = expenses.length ? total / Math.max(1, new Set(filtered.map((e) => e.date)).size) : 0
  const categoryData = Object.entries(filtered.reduce<Record<string, number>>((acc, e) => { acc[e.category || 'Uncategorized'] = (acc[e.category || 'Uncategorized'] || 0) + e.amount; return acc }, {})).map(([name, value]) => ({ name, value }))
  const monthlyData = Array.from({ length: 6 }, (_, index) => { const date = subMonths(new Date(), 5 - index); return { month: format(date, 'MMM'), amount: filtered.filter((e) => isSameMonth(parseISO(e.date), date)).reduce((s, e) => s + e.amount, 0) } })
  const trendData = Array.from({ length: 7 }, (_, index) => { const date = new Date(); date.setDate(date.getDate() - (6 - index)); const key = format(date, 'yyyy-MM-dd'); return { day: format(date, 'EEE'), amount: filtered.filter((e) => e.date === key).reduce((s, e) => s + e.amount, 0) } })
  const largestExpense = filtered.reduce((largest, expense) => expense.amount > largest.amount ? expense : largest, { amount: 0, title: '' } as Expense)
  const topCategory = categoryData.reduce((top, item) => item.value > top.value ? item : top, { name: 'None', value: 0 })
  const averageTransaction = filtered.length ? total / filtered.length : 0

  function navigateTo(section: string) {
    setActive(section)
    window.history.replaceState(null, '', `#${section.toLowerCase()}`)
    window.requestAnimationFrame(() => document.getElementById(section.toLowerCase())?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  function openNew() { setEditing(null); setForm({ title: '', amount: '', date: today(), category: 'Food', notes: '' }); setShowForm(true) }
  function openEdit(expense: Expense) { setEditing(expense); setForm({ title: expense.title, amount: String(expense.amount), date: expense.date, category: expense.category, notes: expense.notes || '' }); setShowForm(true) }
  function saveExpense(event: React.FormEvent) { event.preventDefault(); if (!form.title.trim() || Number(form.amount) <= 0 || !form.date) return; const next = { ...form, amount: Number(form.amount), id: editing?.id || crypto.randomUUID() }; setExpenses((current) => editing ? current.map((e) => e.id === editing.id ? next : e) : [next, ...current]); setShowForm(false) }
  function deleteExpense(id: string) { if (window.confirm('Delete this expense?')) setExpenses((current) => current.filter((e) => e.id !== id)) }
  function exportCsv() { const csv = ['Title,Amount,Date,Category,Notes', ...expenses.map((e) => [e.title, e.amount, e.date, e.category, e.notes || ''].map((v) => `"${String(v).replaceAll('"', '""')}"`).join(','))].join('\n'); const blob = new Blob([csv], { type: 'text/csv' }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'pocket-expenses.csv'; link.click(); URL.revokeObjectURL(url) }
  function exportPdf() { window.print() }
  function importCsv(event: React.ChangeEvent<HTMLInputElement>) { const file = event.target.files?.[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => { const lines = String(reader.result).split('\n').slice(1); const imported = lines.map((line) => line.split(',').map((v) => v.replace(/^"|"$/g, ''))).filter((row) => row[0] && Number(row[1])).map(([title, amount, date, category, notes]) => ({ id: crypto.randomUUID(), title, amount: Number(amount), date, category: category || 'Other', notes })); setExpenses((current) => [...imported, ...current]) }; reader.readAsText(file); event.target.value = '' }

  return <div className="min-h-screen bg-[#090909] text-[#f7f4f0] selection:bg-[#ff7a18]/30">
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-[248px] border-r border-white/[0.07] bg-[#0d0d0d] p-6 lg:flex lg:flex-col">
      <div className="flex items-center gap-3 px-2"><div className="grid size-9 place-items-center rounded-xl bg-[#ff7a18] text-black"><Wallet /></div><span className="text-lg font-semibold tracking-tight">pocket.</span></div>
      <nav className="mt-14 flex flex-col gap-2">{[['Overview', LayoutDashboard, '/'], ['Transactions', Wallet, '/transactions'], ['Analytics', BarChart3, '/analytics'], ['Settings', Settings2, '/settings']].map(([label, Icon, href]) => <a key={String(label)} href={String(href)} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${active === label ? 'bg-[#ff7a18]/10 text-[#ff9a4a]' : 'text-white/45 hover:bg-white/[0.04] hover:text-white'}`}><Icon size={18} />{label}</a>)}</nav>
      <div className="mt-auto rounded-2xl border border-white/[0.08] bg-[#141414] p-4"><div className="mb-3 flex size-9 items-center justify-center rounded-xl bg-[#ff7a18]/15 text-[#ff7a18]"><Sparkles size={18} /></div><p className="text-sm font-medium">Your data is private</p><p className="mt-1 text-xs leading-5 text-white/40">Stored locally in your browser. Export a backup anytime.</p></div>
    </aside>
    <main className="lg:pl-[248px] pt-[92px]"><header className="fixed left-0 right-0 top-0 z-40 flex items-center justify-between border-b border-white/[0.07] bg-[#0a0a0a]/95 px-5 py-5 backdrop-blur sm:px-8 lg:left-[248px] lg:px-12"><div className="flex items-center gap-3"><button className="lg:hidden"><Menu size={21} /></button><div><p className="text-sm text-white/40">{format(new Date(), 'EEEE, MMMM d')}</p><h1 className="mt-1 text-xl font-semibold tracking-tight">Good morning, there.</h1></div></div><button onClick={openNew} className="flex items-center gap-2 rounded-xl bg-[#ff7a18] px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-[#ff9343]"><Plus size={17} /> <span className="hidden sm:inline">Add expense</span></button></header>
      <div className="mx-auto max-w-[1400px] px-5 py-7 sm:px-8 lg:px-12 lg:py-10"><div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end"><div><p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#ff7a18]">{active}</p><h2 className="text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">Your spending, <span className="text-white/35">at a glance.</span></h2></div><div className="flex flex-wrap gap-2"><div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#141414] px-3 py-2 text-sm text-white/55"><CalendarDays size={15} /><select value={filter} onChange={(e) => setFilter(e.target.value)} className="bg-transparent outline-none"><option>All time</option><option>This month</option><option>This year</option></select><ChevronDown size={14} /></div><div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#141414] px-3 py-2 text-sm text-white/55"><Tag size={15} /><select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="max-w-[130px] bg-transparent outline-none"><option>All categories</option>{categories.map((category) => <option key={category}>{category}</option>)}</select></div></div></div>
        <div id="overview" className={`${active === 'Overview' ? '' : 'hidden'} grid gap-3 sm:grid-cols-2 xl:grid-cols-6`}><StatCard label="Total expenditure" value={money(total)} change="All selected records" icon={CircleDollarSign} /><StatCard label="This month" value={money(monthTotal)} change="Calendar month" icon={CalendarDays} /><StatCard label="This year" value={money(yearTotal)} change={`${expenses.length} total transactions`} icon={BarChart3} /><StatCard label="Daily average" value={money(dailyAverage)} change="Across active days" icon={Wallet} /><StatCard label="Avg. transaction" value={money(averageTransaction)} change={`${filtered.length} matching records`} icon={ArrowUpRight} /><StatCard label="Largest expense" value={money(largestExpense.amount)} change={largestExpense.title || 'No transactions yet'} icon={ArrowDownRight} /></div>
        <div className={`${active === 'Overview' ? '' : 'hidden'} mt-5 grid gap-5 xl:grid-cols-[1.7fr_1fr]`}><section className="rounded-2xl border border-white/[0.08] bg-[#111111] p-5 sm:p-6"><div className="mb-6 flex items-center justify-between"><div><h3 className="font-semibold">Spending overview</h3><p className="mt-1 text-xs text-white/35">Monthly expenditure · last 6 months</p></div><a href="/analytics" className="text-xs text-[#ff8a32] hover:underline">View analytics</a></div><div className="h-[250px] w-full"><ResponsiveContainer><AreaChart data={monthlyData}><defs><linearGradient id="orangeFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#ff7a18" stopOpacity={0.28} /><stop offset="100%" stopColor="#ff7a18" stopOpacity={0} /></linearGradient></defs><CartesianGrid vertical={false} stroke="#ffffff0c" /><XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: '#ffffff55', fontSize: 11 }} /><YAxis tickLine={false} axisLine={false} tick={{ fill: '#ffffff55', fontSize: 11 }} tickFormatter={(v) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`} width={42} /><Tooltip contentStyle={{ background: '#1b1b1b', border: '1px solid #ffffff18', borderRadius: 10, color: '#fff' }} formatter={(v) => [money(Number(v)), 'Spent']} /><Area type="monotone" dataKey="amount" stroke="#ff7a18" strokeWidth={2.5} fill="url(#orangeFill)" /></AreaChart></ResponsiveContainer></div></section>
        <section className="rounded-2xl border border-white/[0.08] bg-[#111111] p-5 sm:p-6"><div className="mb-4"><h3 className="font-semibold">By category</h3><p className="mt-1 text-xs text-white/35">Where your money goes · Top: {topCategory.name}</p></div>{categoryData.length ? <><div className="h-[185px]"><ResponsiveContainer><PieChart><Pie data={categoryData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={78} strokeWidth={2} stroke="#111111">{categoryData.map((entry, index) => <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />)}</Pie><Tooltip contentStyle={{ background: '#1b1b1b', border: '1px solid #ffffff18', borderRadius: 10 }} formatter={(v) => money(Number(v))} /></PieChart></ResponsiveContainer></div><div className="flex flex-wrap gap-x-4 gap-y-2">{categoryData.slice(0, 4).map((item, index) => <div key={item.name} className="flex items-center gap-2 text-xs text-white/55"><span className="size-2 rounded-full" style={{ background: chartColors[index % chartColors.length] }} />{item.name}<span className="text-white/80">{Math.round(item.value / total * 100)}%</span></div>)}</div></> : <EmptyState compact onAdd={openNew} />}</section></div>
        <div className="mt-5 grid gap-5 xl:grid-cols-[1.1fr_1.9fr]"><section className={`${active === 'Overview' ? '' : 'hidden'} rounded-2xl border border-white/[0.08] bg-[#111111] p-5 sm:p-6`}><div className="mb-5 flex items-center justify-between"><div><h3 className="font-semibold">Recent expenses</h3><p className="mt-1 text-xs text-white/35">Your latest transactions</p></div><a href="/transactions" className="text-xs text-[#ff8a32] hover:underline">See all</a></div><div className="flex flex-col gap-1">{filtered.slice(0, 5).map((expense) => <div key={expense.id} className="group flex items-center justify-between rounded-xl px-2 py-3 transition hover:bg-white/[0.035]"><div className="flex min-w-0 items-center gap-3"><div className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#ff7a18]/10 text-[#ff8a32]"><Tag size={15} /></div><div className="min-w-0"><p className="truncate text-sm font-medium">{expense.title}</p><p className="text-xs text-white/35">{format(parseISO(expense.date), 'MMM d, yyyy')} · {expense.category}</p></div></div><div className="flex items-center gap-2"><span className="text-sm font-medium">{money(expense.amount)}</span><button onClick={() => openEdit(expense)} className="hidden rounded-lg p-1.5 text-white/30 hover:bg-white/10 hover:text-white group-hover:block"><MoreHorizontal size={16} /></button></div></div>)}{!filtered.length && <EmptyState onAdd={openNew} />}</div></section>
        <section id="analytics" className={`${active === 'Analytics' ? '' : 'hidden'} rounded-2xl border border-white/[0.08] bg-[#111111] p-5 sm:p-6`}><div className="mb-5 flex items-center justify-between"><div><h3 className="font-semibold">Daily trend</h3><p className="mt-1 text-xs text-white/35">Last 7 days</p></div><div className="flex items-center gap-1.5 text-xs text-white/35"><span className="size-2 rounded-full bg-[#ff7a18]" />Spend</div></div><div className="h-[215px]"><ResponsiveContainer><BarChart data={trendData} barSize={20}><CartesianGrid vertical={false} stroke="#ffffff0c" /><XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: '#ffffff55', fontSize: 11 }} /><YAxis hide /><Tooltip cursor={{ fill: '#ffffff08' }} contentStyle={{ background: '#1b1b1b', border: '1px solid #ffffff18', borderRadius: 10 }} formatter={(v) => [money(Number(v)), 'Spent']} /><Bar dataKey="amount" fill="#ff7a18" radius={[5, 5, 2, 2]} /></BarChart></ResponsiveContainer></div></section></div>
        <section id="transactions" className={`${active === 'Transactions' ? '' : 'hidden'} mt-5 rounded-2xl border border-white/[0.08] bg-[#111111] p-5 sm:p-6`}><div className="mb-5 flex flex-col justify-between gap-4 md:flex-row md:items-center"><div><h3 className="font-semibold">All transactions</h3><p className="mt-1 text-xs text-white/35">{filtered.length} records matching your filters</p></div><div className="flex flex-wrap gap-2"><div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#171717] px-3 py-2"><Search size={15} className="text-white/35" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search expenses" className="w-[150px] bg-transparent text-sm outline-none placeholder:text-white/30" /></div><button onClick={exportCsv} title="Export CSV" className="rounded-xl border border-white/[0.08] bg-[#171717] p-2.5 text-white/55 hover:text-white"><Download size={16} /></button><label title="Import CSV" className="cursor-pointer rounded-xl border border-white/[0.08] bg-[#171717] p-2.5 text-white/55 hover:text-white"><Upload size={16} /><input type="file" accept=".csv" onChange={importCsv} className="hidden" /></label></div></div><div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="border-b border-white/[0.07] text-xs text-white/30"><tr><th className="pb-3 font-medium">Expense</th><th className="pb-3 font-medium">Category</th><th className="pb-3 font-medium">Date</th><th className="pb-3 text-right font-medium">Amount</th><th className="pb-3" /></tr></thead><tbody>{filtered.map((expense) => <tr key={expense.id} className="border-b border-white/[0.05] last:border-0"><td className="py-4 font-medium">{expense.title}</td><td className="py-4 text-white/45">{expense.category}</td><td className="py-4 text-white/45">{format(parseISO(expense.date), 'MMM d, yyyy')}</td><td className="py-4 text-right font-medium">{money(expense.amount)}</td><td className="py-4 text-right"><button onClick={() => openEdit(expense)} className="mr-2 text-xs text-[#ff8a32]">Edit</button><button onClick={() => deleteExpense(expense.id)} className="text-white/30 hover:text-red-400"><Trash2 size={15} /></button></td></tr>)}</tbody></table>{!filtered.length && <EmptyState onAdd={openNew} />}</div></section>
        <section id="settings" className={`${active === 'Settings' ? '' : 'hidden'} mt-5 rounded-2xl border border-white/[0.08] bg-[#111111] p-5 sm:p-6`}>
          <h3 className="font-semibold">Settings</h3>
          <p className="mt-1 text-sm text-white/40">Your expenses are stored privately in this browser.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button onClick={exportCsv} className="rounded-xl border border-white/[0.1] bg-[#171717] px-4 py-2.5 text-sm text-white/70 hover:text-white">Export backup</button><button onClick={exportPdf} className="rounded-xl bg-[#ff7a18] px-4 py-2.5 text-sm font-medium text-black hover:bg-[#ff8a32]">Export PDF</button>
            <button onClick={() => { if (window.confirm('Clear all expenses?')) setExpenses([]) }} className="rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-2.5 text-sm text-red-300 hover:bg-red-400/15">Clear all data</button>
          </div>
        </section>
      </div>
    </main>
    {showForm && <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm"><form onSubmit={saveExpense} className="w-full max-w-md rounded-2xl border border-white/[0.1] bg-[#171717] p-6 shadow-2xl"><div className="mb-6 flex items-start justify-between"><div><h2 className="text-xl font-semibold">{editing ? 'Edit expense' : 'Add an expense'}</h2><p className="mt-1 text-sm text-white/40">Keep it simple. You can add details later.</p></div><button type="button" onClick={() => setShowForm(false)} className="text-white/40 hover:text-white"><X size={20} /></button></div><div className="flex flex-col gap-4"><label className="text-sm text-white/65">What did you spend on?<input autoFocus required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Coffee with friends" className="mt-2 w-full rounded-xl border border-white/[0.1] bg-[#0d0d0d] px-3.5 py-3 text-sm outline-none focus:border-[#ff7a18]" /></label><div className="grid grid-cols-2 gap-3"><label className="text-sm text-white/65">Amount<input required type="number" min="1" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="₹ 0" className="mt-2 w-full rounded-xl border border-white/[0.1] bg-[#0d0d0d] px-3.5 py-3 text-sm outline-none focus:border-[#ff7a18]" /></label><label className="text-sm text-white/65">Date<input required type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="mt-2 w-full rounded-xl border border-white/[0.1] bg-[#0d0d0d] px-3.5 py-3 text-sm outline-none focus:border-[#ff7a18]" /></label></div><label className="text-sm text-white/65">Category<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="mt-2 w-full rounded-xl border border-white/[0.1] bg-[#0d0d0d] px-3.5 py-3 text-sm outline-none focus:border-[#ff7a18]"><option>Food</option>{categories.slice(1).map((category) => <option key={category}>{category}</option>)}</select></label><label className="text-sm text-white/65">Notes <span className="text-white/25">(optional)</span><textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} className="mt-2 w-full resize-none rounded-xl border border-white/[0.1] bg-[#0d0d0d] px-3.5 py-3 text-sm outline-none focus:border-[#ff7a18]" /></label></div><button type="submit" className="mt-6 w-full rounded-xl bg-[#ff7a18] py-3 text-sm font-semibold text-black hover:bg-[#ff9343]">{editing ? 'Save changes' : 'Add expense'}</button></form></div>}
  </div>
}

function StatCard({ label, value, change, icon: Icon }: { label: string; value: string; change: string; icon: React.ElementType }) { return <div className="rounded-2xl border border-white/[0.08] bg-[#111111] p-5"><div className="mb-5 flex items-center justify-between"><p className="text-xs text-white/40">{label}</p><Icon size={17} className="text-[#ff7a18]" /></div><p className="text-2xl font-semibold tracking-[-0.04em]">{value}</p><p className="mt-2 flex items-center gap-1 text-[11px] text-white/35">{change}</p></div> }
function EmptyState({ onAdd, compact }: { onAdd: () => void; compact?: boolean }) { return <div className={`flex flex-col items-center justify-center text-center text-white/35 ${compact ? 'h-[170px]' : 'min-h-[180px]'}`}><div className="mb-3 grid size-10 place-items-center rounded-xl bg-white/[0.05] text-white/45"><Wallet size={18} /></div><p className="text-sm">No expenses here yet</p><button onClick={onAdd} className="mt-3 text-xs text-[#ff8a32] hover:underline">Add your first expense</button></div> }
