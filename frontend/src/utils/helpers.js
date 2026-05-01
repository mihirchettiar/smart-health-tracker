// ── BMI helpers ───────────────────────────────────────────────
export const calculateBMI = (weight, height) => {
  const h = height / 100;
  return parseFloat((weight / (h * h)).toFixed(2));
};

export const getBMICategory = (bmi) => {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
};

export const getBMIColor = (category) => {
  const map = {
    Underweight: 'text-blue-400',
    Normal: 'text-green-400',
    Overweight: 'text-yellow-400',
    Obese: 'text-red-400'
  };
  return map[category] || 'text-white';
};

export const getBMIBgColor = (category) => {
  const map = {
    Underweight: 'bg-blue-500/20 border-blue-500/30',
    Normal: 'bg-green-500/20 border-green-500/30',
    Overweight: 'bg-yellow-500/20 border-yellow-500/30',
    Obese: 'bg-red-500/20 border-red-500/30'
  };
  return map[category] || 'bg-white/10';
};

export const getBMIRange = (category) => {
  const map = {
    Underweight: '< 18.5',
    Normal: '18.5 – 24.9',
    Overweight: '25 – 29.9',
    Obese: '≥ 30'
  };
  return map[category] || '';
};

// ── Date helpers ──────────────────────────────────────────────
export const formatDate = (date) => {
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric'
  });
};

export const formatDateTime = (date) => {
  return new Date(date).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
};

export const timeAgo = (date) => {
  const seconds = Math.floor((new Date() - new Date(date)) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
};

// ── Activity level label ──────────────────────────────────────
export const getActivityLabel = (level) => {
  const map = {
    sedentary: 'Sedentary',
    light: 'Lightly Active',
    moderate: 'Moderately Active',
    active: 'Active',
    very_active: 'Very Active'
  };
  return map[level] || level;
};

export const getGoalLabel = (goal) => {
  const map = {
    weight_loss: 'Weight Loss',
    weight_gain: 'Weight Gain',
    maintain: 'Maintain Weight'
  };
  return map[goal] || goal;
};
