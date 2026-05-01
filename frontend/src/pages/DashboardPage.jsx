// ============================================================
// Dashboard Page - Health Overview + Quick Log + Charts
// ============================================================
import { useState, useEffect } from 'react';
import { Scale, TrendingUp, TrendingDown, Minus, Zap, Plus, Target, Droplets, Moon, Footprints } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { calculateBMI, getBMICategory, getBMIColor, getBMIBgColor, formatDate } from '../utils/helpers';
import toast from 'react-hot-toast';

const BMI_ZONES = [
  { label: 'Underweight', range: '< 18.5', color: '#60a5fa', min: 0, max: 18.5 },
  { label: 'Normal', range: '18.5–24.9', color: '#4ade80', min: 18.5, max: 25 },
  { label: 'Overweight', range: '25–29.9', color: '#facc15', min: 25, max: 30 },
  { label: 'Obese', range: '≥ 30', color: '#f87171', min: 30, max: 50 },
];

export default function DashboardPage() {
  const { user, updateUser } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [logForm, setLogForm] = useState({ weight: user?.weight || '', height: user?.height || '', notes: '' });
  const [logging, setLogging] = useState(false);
  const [days, setDays] = useState(30);

  useEffect(() => { fetchAnalytics(); }, [days]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/health/analytics?days=${days}`);
      setAnalytics(res.data.analytics);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogHealth = async (e) => {
    e.preventDefault();
    if (!logForm.weight || !logForm.height) return toast.error('Enter weight and height');
    setLogging(true);
    try {
      await api.post('/health', {
        weight: parseFloat(logForm.weight),
        height: parseFloat(logForm.height),
        notes: logForm.notes
      });
      updateUser({ weight: parseFloat(logForm.weight), height: parseFloat(logForm.height) });
      toast.success('Health record logged! 📊');
      fetchAnalytics();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to log record');
    } finally {
      setLogging(false);
    }
  };

  const currentBMI = user?.weight && user?.height
    ? calculateBMI(user.weight, user.height)
    : analytics?.current?.bmi;
  const bmiCategory = currentBMI ? getBMICategory(currentBMI) : null;

  const chartData = analytics?.bmiTrend?.map(t => ({
    date: formatDate(t.date).split(' ').slice(0, 2).join(' '),
    bmi: t.bmi,
    weight: t.weight
  })) || [];

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="bg-[#1a1a24] border border-white/10 rounded-xl p-3 text-xs shadow-xl">
        <p className="text-white/60 mb-1">{label}</p>
        {payload.map(p => (
          <p key={p.key} style={{ color: p.color }}>{p.name}: <strong>{p.value}</strong></p>
        ))}
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 18 ? 'Afternoon' : 'Evening'}, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-white/40 text-sm mt-1">Here's your health overview</p>
        </div>
        <div className="flex items-center gap-2">
          {[7, 30, 90].map(d => (
            <button key={d} onClick={() => setDays(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${days === d ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'text-white/40 hover:text-white/60 hover:bg-white/5'}`}>
              {d}d
            </button>
          ))}
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* BMI Card */}
        {currentBMI && (
          <div className={`glass-card p-5 col-span-2 lg:col-span-1 border ${getBMIBgColor(bmiCategory)}`}>
            <div className="flex items-start justify-between mb-3">
              <div>
                <p className="text-white/50 text-xs mb-1">Current BMI</p>
                <p className={`font-display text-4xl font-bold ${getBMIColor(bmiCategory)}`}>{currentBMI}</p>
              </div>
              <Scale className={`w-5 h-5 ${getBMIColor(bmiCategory)}`} />
            </div>
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${getBMIBgColor(bmiCategory)} ${getBMIColor(bmiCategory)}`}>
              {bmiCategory}
            </span>
          </div>
        )}

        {/* Weight */}
        <div className="glass-card p-5">
          <p className="text-white/50 text-xs mb-1">Weight</p>
          <p className="font-display text-3xl font-bold text-white">{user?.weight || '—'}<span className="text-sm text-white/40 ml-1">kg</span></p>
          {analytics?.change?.weight !== undefined && (
            <div className={`flex items-center gap-1 mt-2 text-xs ${analytics.change.weight < 0 ? 'text-green-400' : analytics.change.weight > 0 ? 'text-red-400' : 'text-white/40'}`}>
              {analytics.change.weight < 0 ? <TrendingDown className="w-3 h-3" /> : analytics.change.weight > 0 ? <TrendingUp className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
              {analytics.change.weight > 0 ? '+' : ''}{analytics.change.weight?.toFixed(1)} kg this period
            </div>
          )}
        </div>

        {/* Records */}
        <div className="glass-card p-5">
          <p className="text-white/50 text-xs mb-1">Records Logged</p>
          <p className="font-display text-3xl font-bold text-white">{analytics?.totalRecords || 0}</p>
          <p className="text-white/30 text-xs mt-2">Last {days} days</p>
        </div>

        {/* Goal */}
        <div className="glass-card p-5">
          <p className="text-white/50 text-xs mb-1">Health Goal</p>
          <div className="flex items-center gap-2 mt-2">
            <Target className="w-5 h-5 text-green-400" />
            <p className="text-white font-medium text-sm capitalize">
              {user?.goal?.replace('_', ' ') || 'Not set'}
            </p>
          </div>
          <p className="text-white/30 text-xs mt-2 capitalize">{user?.dietaryPreference?.replace('_', '-') || 'No preference'}</p>
        </div>
      </div>

      {/* Charts + Quick Log */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* BMI Trend Chart */}
        <div className="glass-card p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-semibold text-white">BMI Trend</h2>
            <div className="flex items-center gap-3 text-xs text-white/40">
              <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-green-400 inline-block" /> BMI</span>
              <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-blue-400 inline-block" /> Weight</span>
            </div>
          </div>
          {loading ? (
            <div className="h-48 flex items-center justify-center">
              <div className="w-8 h-8 border-2 border-green-500/30 border-t-green-500 rounded-full animate-spin" />
            </div>
          ) : chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="bmiGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#60a5fa" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#60a5fa" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="date" tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 11 }}
                  tickLine={false} axisLine={false} interval="preserveStartEnd" />
                <YAxis yAxisId="bmi" tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 11 }}
                  tickLine={false} axisLine={false} domain={['auto', 'auto']} width={30} />
                <YAxis yAxisId="weight" orientation="right" tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 11 }}
                  tickLine={false} axisLine={false} width={35} />
                <Tooltip content={<CustomTooltip />} />
                <Area yAxisId="bmi" type="monotone" dataKey="bmi" stroke="#22c55e"
                  strokeWidth={2} fill="url(#bmiGrad)" name="BMI" dot={false} activeDot={{ r: 4, fill: '#22c55e' }} />
                <Area yAxisId="weight" type="monotone" dataKey="weight" stroke="#60a5fa"
                  strokeWidth={2} fill="url(#weightGrad)" name="Weight(kg)" dot={false} activeDot={{ r: 4, fill: '#60a5fa' }} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center">
              <p className="text-white/30 text-sm">No data yet. Log your first record!</p>
            </div>
          )}
        </div>

        {/* Quick Log Form */}
        <div className="glass-card p-6">
          <h2 className="font-semibold text-white mb-5 flex items-center gap-2">
            <Plus className="w-4 h-4 text-green-400" /> Log Health Data
          </h2>
          <form onSubmit={handleLogHealth} className="space-y-3">
            <div>
              <label className="text-white/50 text-xs mb-1.5 block">Weight (kg)</label>
              <input type="number" step="0.1" min="1" max="500"
                value={logForm.weight} onChange={e => setLogForm({...logForm, weight: e.target.value})}
                placeholder="e.g. 70.5" className="input-dark" />
            </div>
            <div>
              <label className="text-white/50 text-xs mb-1.5 block">Height (cm)</label>
              <input type="number" step="0.1" min="50" max="300"
                value={logForm.height} onChange={e => setLogForm({...logForm, height: e.target.value})}
                placeholder="e.g. 172" className="input-dark" />
            </div>
            {logForm.weight && logForm.height && (
              <div className="p-3 rounded-xl bg-green-500/10 border border-green-500/20">
                <p className="text-xs text-white/50">Calculated BMI</p>
                <p className={`font-mono font-bold text-lg ${getBMIColor(getBMICategory(calculateBMI(parseFloat(logForm.weight), parseFloat(logForm.height))))}`}>
                  {calculateBMI(parseFloat(logForm.weight), parseFloat(logForm.height))}
                  <span className="text-xs text-white/40 ml-2">{getBMICategory(calculateBMI(parseFloat(logForm.weight), parseFloat(logForm.height)))}</span>
                </p>
              </div>
            )}
            <div>
              <label className="text-white/50 text-xs mb-1.5 block">Notes (optional)</label>
              <input type="text" value={logForm.notes} onChange={e => setLogForm({...logForm, notes: e.target.value})}
                placeholder="e.g. After workout" className="input-dark" />
            </div>
            <button type="submit" disabled={logging} className="btn-brand w-full">
              {logging ? 'Saving...' : 'Log Record'}
            </button>
          </form>
        </div>
      </div>

      {/* BMI Reference Zones */}
      <div className="glass-card p-6">
        <h2 className="font-semibold text-white mb-4">BMI Reference Zones</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {BMI_ZONES.map(zone => (
            <div key={zone.label}
              className={`p-4 rounded-xl border ${bmiCategory === zone.label ? 'border-opacity-60' : 'border-white/5'}`}
              style={{ background: `${zone.color}10`, borderColor: bmiCategory === zone.label ? zone.color : undefined }}>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-2 h-2 rounded-full" style={{ background: zone.color }} />
                <span className="text-xs font-semibold" style={{ color: zone.color }}>{zone.label}</span>
                {bmiCategory === zone.label && <span className="text-xs text-white/40">← you</span>}
              </div>
              <p className="text-white/50 text-xs font-mono">{zone.range}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Insights */}
      {analytics?.insights && analytics.insights.length > 0 && (
        <div className="glass-card p-6">
          <h2 className="font-semibold text-white mb-4 flex items-center gap-2">
            <Zap className="w-4 h-4 text-yellow-400" /> Smart Insights
          </h2>
          <div className="space-y-3">
            {analytics.insights.map((insight, i) => {
              const colors = { success: 'border-green-500/30 bg-green-500/5', warning: 'border-yellow-500/30 bg-yellow-500/5', danger: 'border-red-500/30 bg-red-500/5', info: 'border-blue-500/30 bg-blue-500/5' };
              return (
                <div key={i} className={`p-4 rounded-xl border ${colors[insight.type] || colors.info}`}>
                  <p className="text-white/80 text-sm">{insight.message}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
