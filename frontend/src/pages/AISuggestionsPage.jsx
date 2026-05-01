// ============================================================
// AI Suggestions Page - Meal Plans powered by AI
// ============================================================
import { useState, useEffect } from 'react';
import { Sparkles, Utensils, Coffee, Sun, Moon, Apple, TrendingUp, RefreshCw, ChefHat, Flame, Beef, Wheat } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { calculateBMI, getBMICategory, getBMIColor, getGoalLabel } from '../utils/helpers';
import toast from 'react-hot-toast';

const MacroBadge = ({ icon: Icon, value, unit, label, color }) => (
  <div className={`flex flex-col items-center p-3 rounded-xl ${color} border`}>
    <Icon className="w-4 h-4 mb-1 opacity-70" />
    <span className="font-mono font-bold text-sm">{value}{unit}</span>
    <span className="text-xs opacity-60 mt-0.5">{label}</span>
  </div>
);

const MealCard = ({ title, icon: Icon, meal, iconColor }) => {
  if (!meal) return null;
  return (
    <div className="glass-card p-5">
      <div className="flex items-center gap-2 mb-4">
        <div className={`w-8 h-8 rounded-lg ${iconColor} flex items-center justify-center`}>
          <Icon className="w-4 h-4" />
        </div>
        <h3 className="font-semibold text-white">{title}</h3>
        <span className="ml-auto text-xs text-white/40 font-mono flex items-center gap-1">
          <Flame className="w-3 h-3 text-orange-400" />{meal.calories} cal
        </span>
      </div>

      <h4 className="text-white font-medium text-sm mb-1">{meal.name}</h4>
      <p className="text-white/40 text-xs mb-3 leading-relaxed">{meal.description}</p>

      {/* Macros */}
      <div className="grid grid-cols-3 gap-2 mb-3">
        <MacroBadge icon={Beef} value={meal.protein} unit="g" label="Protein" color="bg-blue-500/10 border-blue-500/20 text-blue-300" />
        <MacroBadge icon={Wheat} value={meal.carbs} unit="g" label="Carbs" color="bg-yellow-500/10 border-yellow-500/20 text-yellow-300" />
        <MacroBadge icon={Flame} value={meal.fat} unit="g" label="Fat" color="bg-orange-500/10 border-orange-500/20 text-orange-300" />
      </div>

      {/* Ingredients */}
      {meal.ingredients && meal.ingredients.length > 0 && (
        <div>
          <p className="text-white/30 text-xs mb-2">Ingredients</p>
          <div className="flex flex-wrap gap-1.5">
            {meal.ingredients.map((ing, i) => (
              <span key={i} className="px-2 py-0.5 rounded-full bg-white/5 border border-white/8 text-white/50 text-xs">
                {ing}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default function AISuggestionsPage() {
  const { user } = useAuth();
  const [mealPlan, setMealPlan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [form, setForm] = useState({
    goal: user?.goal || 'maintain',
    dietaryPreference: user?.dietaryPreference || 'non_veg'
  });

  useEffect(() => { loadHistory(); }, []);

  const loadHistory = async () => {
    try {
      const res = await api.get('/ai/meal-history');
      setHistory(res.data.plans);
      if (res.data.plans.length > 0) setMealPlan(res.data.plans[0]);
    } catch (err) {}
  };

  const currentBMI = user?.weight && user?.height
    ? calculateBMI(user.weight, user.height) : null;
  const bmiCategory = currentBMI ? getBMICategory(currentBMI) : null;

  const generatePlan = async () => {
    if (!currentBMI) {
      return toast.error('Please update your height and weight in Profile first!');
    }
    setLoading(true);
    try {
      const res = await api.post('/ai/meal-plan', {
        bmi: currentBMI,
        bmiCategory,
        goal: form.goal,
        dietaryPreference: form.dietaryPreference
      });
      setMealPlan(res.data.mealPlan);
      toast.success(res.data.cached ? 'Loaded cached plan ✨' : 'AI meal plan generated! 🍽️');
      loadHistory();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Generation failed');
    } finally {
      setLoading(false);
    }
  };

  const MEAL_CONFIG = [
    { key: 'breakfast', title: 'Breakfast', icon: Coffee, iconColor: 'bg-orange-500/20 text-orange-400' },
    { key: 'lunch', title: 'Lunch', icon: Sun, iconColor: 'bg-yellow-500/20 text-yellow-400' },
    { key: 'dinner', title: 'Dinner', icon: Moon, iconColor: 'bg-blue-500/20 text-blue-400' },
    { key: 'snacks', title: 'Snack', icon: Apple, iconColor: 'bg-green-500/20 text-green-400' },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-bold text-white flex items-center gap-3">
          <Sparkles className="w-6 h-6 text-green-400" /> AI Meal Suggestions
        </h1>
        <p className="text-white/40 text-sm mt-1">Personalized meal plans based on your BMI and goals</p>
      </div>

      <div className="grid lg:grid-cols-4 gap-6">
        {/* Config panel */}
        <div className="lg:col-span-1 space-y-4">
          <div className="glass-card p-5">
            <h3 className="font-semibold text-white mb-4 flex items-center gap-2 text-sm">
              <ChefHat className="w-4 h-4 text-green-400" /> Generate Plan
            </h3>

            {/* BMI display */}
            {currentBMI ? (
              <div className="p-3 rounded-xl bg-white/5 border border-white/8 mb-4">
                <p className="text-white/40 text-xs mb-1">Your BMI</p>
                <p className={`font-display text-2xl font-bold ${getBMIColor(bmiCategory)}`}>{currentBMI}</p>
                <p className={`text-xs font-medium mt-0.5 ${getBMIColor(bmiCategory)}`}>{bmiCategory}</p>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/20 mb-4">
                <p className="text-yellow-400 text-xs">⚠️ Update height & weight in Profile to get personalized plans</p>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="text-white/50 text-xs mb-1.5 block">Health Goal</label>
                <select value={form.goal} onChange={e => setForm(f => ({...f, goal: e.target.value}))}
                  className="input-dark bg-[#1a1a24] text-sm py-2 appearance-none">
                  <option value="weight_loss">Weight Loss</option>
                  <option value="weight_gain">Weight Gain</option>
                  <option value="maintain">Maintain</option>
                </select>
              </div>
              <div>
                <label className="text-white/50 text-xs mb-1.5 block">Dietary Preference</label>
                <select value={form.dietaryPreference} onChange={e => setForm(f => ({...f, dietaryPreference: e.target.value}))}
                  className="input-dark bg-[#1a1a24] text-sm py-2 appearance-none">
                  <option value="veg">Vegetarian 🥦</option>
                  <option value="non_veg">Non-Vegetarian 🍗</option>
                  <option value="vegan">Vegan 🌿</option>
                </select>
              </div>
            </div>

            <button onClick={generatePlan} disabled={loading}
              className="btn-brand w-full mt-4 flex items-center justify-center gap-2 text-sm">
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" /> Generate Plan
                </>
              )}
            </button>
          </div>

          {/* History */}
          {history.length > 0 && (
            <div className="glass-card p-5">
              <h3 className="font-semibold text-white mb-3 text-sm">Recent Plans</h3>
              <div className="space-y-2">
                {history.slice(0, 5).map(plan => (
                  <button key={plan._id} onClick={() => setMealPlan(plan)}
                    className={`w-full text-left p-3 rounded-xl border transition-all text-xs
                      ${mealPlan?._id === plan._id ? 'border-green-500/30 bg-green-500/10' : 'border-white/5 hover:border-white/10 hover:bg-white/3'}`}>
                    <p className="text-white/70 font-medium">{getGoalLabel(plan.goal)}</p>
                    <p className="text-white/30 mt-0.5 capitalize">{plan.dietaryPreference.replace('_', '-')} · BMI {plan.bmi}</p>
                    <p className="text-green-400/60 mt-0.5">{plan.generatedBy === 'openai' ? '✨ AI' : '⚡ Smart'}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Meal plan display */}
        <div className="lg:col-span-3">
          {loading && (
            <div className="glass-card p-12 flex flex-col items-center justify-center gap-4">
              <div className="relative">
                <div className="w-16 h-16 rounded-full border-2 border-green-500/20 border-t-green-500 animate-spin" />
                <Sparkles className="w-6 h-6 text-green-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
              </div>
              <div className="text-center">
                <p className="text-white font-medium">AI is crafting your meal plan...</p>
                <p className="text-white/30 text-sm mt-1">Analyzing BMI, goals, and dietary preferences</p>
              </div>
            </div>
          )}

          {!loading && mealPlan && (
            <div className="space-y-4 animate-fade-in">
              {/* Plan header */}
              <div className="glass-card p-5 flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h2 className="font-semibold text-white flex items-center gap-2">
                    <Utensils className="w-4 h-4 text-green-400" />
                    Daily Meal Plan
                    <span className="text-xs px-2 py-0.5 rounded-full bg-green-500/15 text-green-400 border border-green-500/20">
                      {mealPlan.generatedBy === 'openai' ? '✨ AI Generated' : '⚡ Smart Plan'}
                    </span>
                  </h2>
                  <p className="text-white/40 text-xs mt-1">
                    Goal: {getGoalLabel(mealPlan.goal)} · {mealPlan.dietaryPreference?.replace('_', '-')} · BMI {mealPlan.bmi}
                  </p>
                </div>

                {/* Daily totals */}
                <div className="flex items-center gap-4 text-center">
                  <div>
                    <p className="font-mono font-bold text-white text-lg">{mealPlan.totalCalories}</p>
                    <p className="text-white/30 text-xs">Total Cal</p>
                  </div>
                  <div>
                    <p className="font-mono font-bold text-blue-400 text-lg">{mealPlan.totalProtein}g</p>
                    <p className="text-white/30 text-xs">Protein</p>
                  </div>
                  <div>
                    <p className="font-mono font-bold text-yellow-400 text-lg">{mealPlan.totalCarbs}g</p>
                    <p className="text-white/30 text-xs">Carbs</p>
                  </div>
                  <div>
                    <p className="font-mono font-bold text-orange-400 text-lg">{mealPlan.totalFat}g</p>
                    <p className="text-white/30 text-xs">Fat</p>
                  </div>
                </div>
              </div>

              {/* Meal cards grid */}
              <div className="grid md:grid-cols-2 gap-4">
                {MEAL_CONFIG.map(({ key, title, icon, iconColor }) => {
                  const meal = key === 'snacks' ? mealPlan.snacks?.[0] : mealPlan[key];
                  return <MealCard key={key} title={title} icon={icon} meal={meal} iconColor={iconColor} />;
                })}
              </div>

              {/* Tips */}
              {mealPlan.tips && mealPlan.tips.length > 0 && (
                <div className="glass-card p-5">
                  <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-green-400" /> Health Tips
                  </h3>
                  <div className="grid md:grid-cols-2 gap-3">
                    {mealPlan.tips.map((tip, i) => (
                      <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-white/3 border border-white/5">
                        <div className="w-5 h-5 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <span className="text-green-400 text-xs font-bold">{i + 1}</span>
                        </div>
                        <p className="text-white/60 text-sm leading-relaxed">{tip}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {!loading && !mealPlan && (
            <div className="glass-card p-12 flex flex-col items-center justify-center gap-4 text-center">
              <div className="w-16 h-16 rounded-2xl bg-green-500/10 border border-green-500/20 flex items-center justify-center">
                <Sparkles className="w-8 h-8 text-green-400" />
              </div>
              <div>
                <h3 className="text-white font-semibold text-lg">Generate Your First Meal Plan</h3>
                <p className="text-white/30 text-sm mt-2">Set your goal and preference, then click Generate Plan</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
