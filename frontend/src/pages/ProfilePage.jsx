// ============================================================
// Profile Page - Edit user profile and health details
// ============================================================
import { useState } from 'react';
import { User, Save, Shield, Key } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { calculateBMI, getBMICategory, getBMIColor } from '../utils/helpers';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    age: user?.age || '',
    gender: user?.gender || '',
    height: user?.height || '',
    weight: user?.weight || '',
    activityLevel: user?.activityLevel || '',
    goal: user?.goal || '',
    dietaryPreference: user?.dietaryPreference || '',
  });
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [saving, setSaving] = useState(false);
  const [changingPwd, setChangingPwd] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {};
      Object.keys(form).forEach(k => { if (form[k] !== '') payload[k] = form[k] !== '' ? (typeof form[k] === 'string' && !isNaN(form[k]) && k !== 'name' && k !== 'gender' && k !== 'activityLevel' && k !== 'goal' && k !== 'dietaryPreference' ? parseFloat(form[k]) : form[k]) : undefined; });
      const res = await api.put('/users/profile', payload);
      updateUser(res.data.user);
      toast.success('Profile updated! ✅');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword !== pwdForm.confirmPassword) return toast.error('Passwords do not match');
    if (pwdForm.newPassword.length < 6) return toast.error('Password must be at least 6 chars');
    setChangingPwd(true);
    try {
      await api.put('/auth/change-password', { currentPassword: pwdForm.currentPassword, newPassword: pwdForm.newPassword });
      toast.success('Password changed!');
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed');
    } finally {
      setChangingPwd(false);
    }
  };

  const currentBMI = form.weight && form.height ? calculateBMI(parseFloat(form.weight), parseFloat(form.height)) : null;
  const bmiCat = currentBMI ? getBMICategory(currentBMI) : null;

  const Field = ({ label, name, type = 'text', ...rest }) => (
    <div>
      <label className="block text-sm text-white/50 mb-1.5">{label}</label>
      <input type={type} value={form[name]} onChange={e => setForm({...form, [name]: e.target.value})}
        className="input-dark" {...rest} />
    </div>
  );

  const Select = ({ label, name, options }) => (
    <div>
      <label className="block text-sm text-white/50 mb-1.5">{label}</label>
      <select value={form[name]} onChange={e => setForm({...form, [name]: e.target.value})}
        className="input-dark bg-[#1a1a24] appearance-none">
        <option value="">Select...</option>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Your Profile</h1>
        <p className="text-white/40 text-sm mt-1">Manage your personal health information</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Profile card */}
        <div className="glass-card p-6 text-center">
          <div className="w-20 h-20 rounded-2xl bg-green-500/15 border border-green-500/20 flex items-center justify-center mx-auto mb-4">
            <span className="font-display text-3xl font-bold text-green-400">
              {user?.name?.charAt(0)?.toUpperCase()}
            </span>
          </div>
          <h2 className="font-semibold text-white">{user?.name}</h2>
          <p className="text-white/40 text-sm">{user?.email}</p>
          <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10">
            <Shield className="w-3 h-3 text-green-400" />
            <span className="text-xs text-white/60 capitalize">{user?.role}</span>
          </div>

          {currentBMI && (
            <div className="mt-4 p-4 rounded-xl bg-white/5 border border-white/8">
              <p className="text-white/40 text-xs mb-1">Live BMI Preview</p>
              <p className={`font-display text-3xl font-bold ${getBMIColor(bmiCat)}`}>{currentBMI}</p>
              <p className={`text-sm font-medium mt-1 ${getBMIColor(bmiCat)}`}>{bmiCat}</p>
            </div>
          )}
        </div>

        {/* Edit form */}
        <div className="glass-card p-6 lg:col-span-2">
          <h3 className="font-semibold text-white mb-5 flex items-center gap-2">
            <User className="w-4 h-4 text-green-400" /> Personal Details
          </h3>
          <form onSubmit={handleSave} className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Field label="Full Name" name="name" placeholder="Your name" />
            </div>
            <Field label="Age" name="age" type="number" min="1" max="120" placeholder="25" />
            <Select label="Gender" name="gender" options={[
              { value: 'male', label: 'Male' },
              { value: 'female', label: 'Female' },
              { value: 'other', label: 'Other' }
            ]} />
            <Field label="Height (cm)" name="height" type="number" step="0.1" min="50" max="300" placeholder="172" />
            <Field label="Weight (kg)" name="weight" type="number" step="0.1" min="1" max="500" placeholder="70" />
            <Select label="Activity Level" name="activityLevel" options={[
              { value: 'sedentary', label: 'Sedentary (office job)' },
              { value: 'light', label: 'Light (1-3 days/week)' },
              { value: 'moderate', label: 'Moderate (3-5 days/week)' },
              { value: 'active', label: 'Active (6-7 days/week)' },
              { value: 'very_active', label: 'Very Active (athlete)' }
            ]} />
            <Select label="Health Goal" name="goal" options={[
              { value: 'weight_loss', label: 'Weight Loss' },
              { value: 'weight_gain', label: 'Weight Gain' },
              { value: 'maintain', label: 'Maintain Weight' }
            ]} />
            <div className="col-span-2">
              <Select label="Dietary Preference" name="dietaryPreference" options={[
                { value: 'veg', label: 'Vegetarian' },
                { value: 'non_veg', label: 'Non-Vegetarian' },
                { value: 'vegan', label: 'Vegan' }
              ]} />
            </div>
            <div className="col-span-2">
              <button type="submit" disabled={saving} className="btn-brand flex items-center gap-2">
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Change Password */}
      <div className="glass-card p-6">
        <h3 className="font-semibold text-white mb-5 flex items-center gap-2">
          <Key className="w-4 h-4 text-green-400" /> Change Password
        </h3>
        <form onSubmit={handlePasswordChange} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { key: 'currentPassword', label: 'Current Password' },
            { key: 'newPassword', label: 'New Password' },
            { key: 'confirmPassword', label: 'Confirm New Password' }
          ].map(({ key, label }) => (
            <div key={key}>
              <label className="block text-sm text-white/50 mb-1.5">{label}</label>
              <input type="password" value={pwdForm[key]}
                onChange={e => setPwdForm({...pwdForm, [key]: e.target.value})}
                className="input-dark" placeholder="••••••••" />
            </div>
          ))}
          <div className="md:col-span-3">
            <button type="submit" disabled={changingPwd}
              className="px-5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white/80 hover:bg-white/10 transition-all text-sm font-medium flex items-center gap-2">
              <Key className="w-4 h-4" />
              {changingPwd ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
