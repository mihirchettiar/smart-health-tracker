// ============================================================
// AI Controller - Meal Plan Generation
// Uses OpenAI if key available, falls back to rule-based logic
// ============================================================
const MealPlan = require('../models/MealPlan');
const NodeCache = require('node-cache');

// Cache meal plans for 24 hours (avoid repeated AI calls)
const cache = new NodeCache({ stdTTL: 86400 });

// ── Generate meal plan ────────────────────────────────────────
const generateMealPlan = async (req, res, next) => {
  try {
    const { bmi, bmiCategory, goal, dietaryPreference } = req.body;

    if (!bmi || !goal || !dietaryPreference) {
      return res.status(400).json({ error: 'bmi, goal, and dietaryPreference are required' });
    }

    // Check cache first
    const cacheKey = `meal_${bmiCategory}_${goal}_${dietaryPreference}`;
    const cached = cache.get(cacheKey);
    if (cached) {
      return res.json({ mealPlan: cached, cached: true });
    }

    let mealPlan, generatedBy;

    // Try OpenAI first
    if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'sk-your-openai-api-key-here') {
      try {
        mealPlan = await generateWithOpenAI(bmi, bmiCategory, goal, dietaryPreference);
        generatedBy = 'openai';
      } catch (aiErr) {
        console.warn('OpenAI failed, using rule-based:', aiErr.message);
        mealPlan = generateRuleBased(bmiCategory, goal, dietaryPreference);
        generatedBy = 'rule_based';
      }
    } else {
      mealPlan = generateRuleBased(bmiCategory, goal, dietaryPreference);
      generatedBy = 'rule_based';
    }

    // Calculate totals
    const meals = [mealPlan.breakfast, mealPlan.lunch, mealPlan.dinner, ...(mealPlan.snacks || [])];
    const totals = meals.reduce((acc, m) => {
      acc.calories += m?.calories || 0;
      acc.protein += m?.protein || 0;
      acc.carbs += m?.carbs || 0;
      acc.fat += m?.fat || 0;
      return acc;
    }, { calories: 0, protein: 0, carbs: 0, fat: 0 });

    // Save to DB
    const savedPlan = await MealPlan.create({
      user: req.user._id,
      bmi, bmiCategory, goal, dietaryPreference,
      ...mealPlan,
      totalCalories: totals.calories,
      totalProtein: totals.protein,
      totalCarbs: totals.carbs,
      totalFat: totals.fat,
      generatedBy,
      cacheKey
    });

    // Store in cache
    cache.set(cacheKey, savedPlan);

    res.json({ mealPlan: savedPlan, cached: false });
  } catch (err) {
    next(err);
  }
};

// ── Get meal plan history ─────────────────────────────────────
const getMealHistory = async (req, res, next) => {
  try {
    const plans = await MealPlan.find({ user: req.user._id })
      .sort({ generatedAt: -1 })
      .limit(10);
    res.json({ plans });
  } catch (err) {
    next(err);
  }
};

// ── OpenAI meal generation ────────────────────────────────────
const generateWithOpenAI = async (bmi, bmiCategory, goal, dietaryPreference) => {
  const OpenAI = require('openai');
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const dietLabel = dietaryPreference === 'veg' ? 'vegetarian' :
    dietaryPreference === 'vegan' ? 'vegan' : 'non-vegetarian';

  const goalLabel = goal === 'weight_loss' ? 'lose weight' :
    goal === 'weight_gain' ? 'gain weight' : 'maintain weight';

  const prompt = `Create a healthy daily meal plan for a person with:
- BMI: ${bmi} (${bmiCategory})
- Goal: ${goalLabel}
- Diet: ${dietLabel}

Respond ONLY with valid JSON in this exact format:
{
  "breakfast": {"name":"...","calories":300,"protein":15,"carbs":40,"fat":8,"description":"...","ingredients":["..."]},
  "lunch": {"name":"...","calories":500,"protein":25,"carbs":60,"fat":15,"description":"...","ingredients":["..."]},
  "dinner": {"name":"...","calories":450,"protein":30,"carbs":50,"fat":12,"description":"...","ingredients":["..."]},
  "snacks": [{"name":"...","calories":150,"protein":5,"carbs":20,"fat":5,"description":"...","ingredients":["..."]}],
  "tips": ["tip1","tip2","tip3"]
}`;

  const response = await client.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.7,
    max_tokens: 1000
  });

  const text = response.choices[0].message.content;
  const clean = text.replace(/```json|```/g, '').trim();
  return JSON.parse(clean);
};

// ── Rule-based meal generation ────────────────────────────────
const generateRuleBased = (bmiCategory, goal, dietaryPreference) => {
  const isVeg = dietaryPreference !== 'non_veg';
  const plans = getMealDatabase(isVeg);

  let selectedPlan;
  if (goal === 'weight_loss') {
    selectedPlan = plans.weightLoss;
  } else if (goal === 'weight_gain') {
    selectedPlan = plans.weightGain;
  } else {
    selectedPlan = plans.maintain;
  }

  // Add BMI-specific tips
  const tips = getBMITips(bmiCategory, goal);

  return { ...selectedPlan, tips };
};

const getBMITips = (category, goal) => {
  const tips = {
    Underweight: [
      'Eat 5–6 smaller meals throughout the day',
      'Add healthy fats like avocados, nuts, and olive oil',
      'Drink smoothies with protein powder for extra calories',
      'Focus on strength training to build muscle mass'
    ],
    Normal: [
      'Maintain balanced macronutrients: 40% carbs, 30% protein, 30% fat',
      'Stay hydrated — drink 8–10 glasses of water daily',
      'Exercise 150 minutes per week at moderate intensity',
      'Eat plenty of fruits and vegetables'
    ],
    Overweight: [
      'Create a moderate calorie deficit of 300–500 cal/day',
      'Prioritize high-fiber foods to stay full longer',
      'Limit processed foods and added sugars',
      'Do cardio 4–5 times per week'
    ],
    Obese: [
      'Consult a healthcare professional before starting any diet',
      'Start with low-impact exercise like walking or swimming',
      'Track your meals and calories consistently',
      'Focus on whole, unprocessed foods'
    ]
  };
  return tips[category] || tips.Normal;
};

// ── Meal database ─────────────────────────────────────────────
const getMealDatabase = (isVeg) => {
  if (isVeg) {
    return {
      weightLoss: {
        breakfast: { name: 'Overnight Oats with Berries', calories: 280, protein: 12, carbs: 45, fat: 6, description: 'Creamy oats soaked overnight with fresh berries and chia seeds', ingredients: ['Rolled oats', 'Almond milk', 'Mixed berries', 'Chia seeds', 'Honey'] },
        lunch: { name: 'Quinoa Buddha Bowl', calories: 420, protein: 18, carbs: 55, fat: 12, description: 'Colorful bowl with quinoa, roasted vegetables, and tahini dressing', ingredients: ['Quinoa', 'Chickpeas', 'Roasted sweet potato', 'Spinach', 'Tahini', 'Lemon'] },
        dinner: { name: 'Palak Tofu Curry', calories: 380, protein: 22, carbs: 30, fat: 14, description: 'Spiced spinach curry with firm tofu and brown rice', ingredients: ['Tofu', 'Spinach', 'Tomatoes', 'Brown rice', 'Spices', 'Ginger'] },
        snacks: [{ name: 'Apple with Almond Butter', calories: 160, protein: 4, carbs: 22, fat: 8, description: 'Crisp apple slices with natural almond butter', ingredients: ['Apple', 'Almond butter'] }]
      },
      weightGain: {
        breakfast: { name: 'Peanut Butter Banana Smoothie Bowl', calories: 520, protein: 20, carbs: 70, fat: 18, description: 'Thick smoothie bowl topped with granola and nuts', ingredients: ['Banana', 'Peanut butter', 'Greek yogurt', 'Granola', 'Mixed nuts', 'Honey'] },
        lunch: { name: 'Paneer Paratha with Dal', calories: 680, protein: 28, carbs: 80, fat: 22, description: 'Stuffed whole wheat flatbread with cottage cheese and lentil soup', ingredients: ['Whole wheat flour', 'Paneer', 'Yellow dal', 'Ghee', 'Spices'] },
        dinner: { name: 'Rajma with Jeera Rice', calories: 620, protein: 25, carbs: 90, fat: 16, description: 'Kidney bean curry with cumin-spiced basmati rice', ingredients: ['Kidney beans', 'Basmati rice', 'Tomatoes', 'Onions', 'Cream', 'Spices'] },
        snacks: [{ name: 'Trail Mix & Banana', calories: 280, protein: 8, carbs: 38, fat: 12, description: 'Energy-dense mix of dried fruits and nuts', ingredients: ['Mixed nuts', 'Dried fruits', 'Dark chocolate chips', 'Banana'] }]
      },
      maintain: {
        breakfast: { name: 'Veggie Egg White Omelette', calories: 320, protein: 22, carbs: 18, fat: 10, description: 'Fluffy egg white omelette with colorful vegetables', ingredients: ['Egg whites', 'Bell peppers', 'Spinach', 'Onion', 'Cheese', 'Herbs'] },
        lunch: { name: 'Mixed Dal with Roti', calories: 480, protein: 20, carbs: 68, fat: 12, description: 'Five-lentil dal with whole wheat flatbread and salad', ingredients: ['Mixed lentils', 'Whole wheat roti', 'Onions', 'Tomatoes', 'Spices', 'Salad'] },
        dinner: { name: 'Vegetable Biryani', calories: 440, protein: 16, carbs: 72, fat: 11, description: 'Aromatic basmati rice with mixed vegetables and saffron', ingredients: ['Basmati rice', 'Mixed vegetables', 'Saffron', 'Fried onions', 'Spices', 'Raita'] },
        snacks: [{ name: 'Sprouts Chaat', calories: 180, protein: 9, carbs: 28, fat: 3, description: 'Tangy sprouted moong bean snack with spices', ingredients: ['Moong sprouts', 'Tomato', 'Onion', 'Lemon', 'Chaat masala'] }]
      }
    };
  } else {
    return {
      weightLoss: {
        breakfast: { name: 'Egg White Veggie Scramble', calories: 260, protein: 28, carbs: 12, fat: 8, description: 'High-protein scrambled egg whites with spinach and mushrooms', ingredients: ['Egg whites', 'Spinach', 'Mushrooms', 'Bell pepper', 'Olive oil', 'Herbs'] },
        lunch: { name: 'Grilled Chicken Salad', calories: 380, protein: 35, carbs: 20, fat: 14, description: 'Lean grilled chicken over mixed greens with light vinaigrette', ingredients: ['Chicken breast', 'Mixed greens', 'Cherry tomatoes', 'Cucumber', 'Olive oil', 'Lemon'] },
        dinner: { name: 'Baked Salmon with Steamed Broccoli', calories: 420, protein: 40, carbs: 18, fat: 18, description: 'Omega-3 rich salmon fillet with garlic roasted broccoli', ingredients: ['Salmon fillet', 'Broccoli', 'Garlic', 'Lemon', 'Olive oil', 'Dill'] },
        snacks: [{ name: 'Hard-Boiled Eggs', calories: 140, protein: 12, carbs: 1, fat: 10, description: 'Simple protein-packed snack', ingredients: ['Eggs', 'Salt', 'Pepper'] }]
      },
      weightGain: {
        breakfast: { name: 'Chicken Omelette with Toast', calories: 580, protein: 38, carbs: 48, fat: 22, description: 'Protein-packed omelette with whole grain toast and avocado', ingredients: ['Eggs', 'Chicken', 'Avocado', 'Whole grain bread', 'Cheese', 'Herbs'] },
        lunch: { name: 'Mutton Biryani', calories: 720, protein: 42, carbs: 85, fat: 24, description: 'Aromatic basmati rice with tender mutton pieces', ingredients: ['Mutton', 'Basmati rice', 'Saffron', 'Fried onions', 'Yogurt', 'Spices'] },
        dinner: { name: 'Chicken Tikka Masala with Naan', calories: 680, protein: 45, carbs: 65, fat: 22, description: 'Creamy tomato-based chicken curry with soft naan bread', ingredients: ['Chicken', 'Tomatoes', 'Cream', 'Naan', 'Onions', 'Spices'] },
        snacks: [{ name: 'Protein Shake with Banana', calories: 320, protein: 25, carbs: 42, fat: 6, description: 'Post-workout recovery shake', ingredients: ['Whey protein', 'Banana', 'Milk', 'Peanut butter'] }]
      },
      maintain: {
        breakfast: { name: 'Greek Yogurt Parfait with Granola', calories: 350, protein: 22, carbs: 42, fat: 10, description: 'Layered yogurt with berries, granola and honey', ingredients: ['Greek yogurt', 'Mixed berries', 'Granola', 'Honey', 'Chia seeds'] },
        lunch: { name: 'Grilled Fish Tacos', calories: 480, protein: 32, carbs: 52, fat: 14, description: 'Crispy fish in corn tortillas with slaw and lime crema', ingredients: ['White fish', 'Corn tortillas', 'Cabbage slaw', 'Avocado', 'Lime', 'Spices'] },
        dinner: { name: 'Chicken Stir-fry with Brown Rice', calories: 460, protein: 38, carbs: 50, fat: 12, description: 'Colorful vegetables and chicken in savory sauce', ingredients: ['Chicken breast', 'Mixed vegetables', 'Brown rice', 'Soy sauce', 'Ginger', 'Garlic'] },
        snacks: [{ name: 'Mixed Nuts & String Cheese', calories: 200, protein: 10, carbs: 8, fat: 14, description: 'Balanced protein and fat snack', ingredients: ['Mixed nuts', 'String cheese'] }]
      }
    };
  }
};

module.exports = { generateMealPlan, getMealHistory };
