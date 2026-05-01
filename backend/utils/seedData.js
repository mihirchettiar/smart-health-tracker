// ============================================================
// Seed Data - Populate DB with sample users and health records
// Run: node utils/seedData.js
// ============================================================
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const HealthRecord = require('../models/HealthRecord');

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/smart-health-tracker');
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await HealthRecord.deleteMany({});
    console.log('🗑️  Cleared existing data');

    // Create admin user
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@smarthealth.com',
      password: 'Admin@123',
      role: 'admin',
      age: 30,
      gender: 'male',
      height: 175,
      weight: 70,
      activityLevel: 'moderate',
      goal: 'maintain',
      dietaryPreference: 'non_veg'
    });

    // Create sample user
    const user = await User.create({
      name: 'Rahul Sharma',
      email: 'rahul@example.com',
      password: 'User@123',
      role: 'user',
      age: 25,
      gender: 'male',
      height: 172,
      weight: 78,
      activityLevel: 'light',
      goal: 'weight_loss',
      dietaryPreference: 'non_veg'
    });

    // Create another sample user
    const user2 = await User.create({
      name: 'Priya Patel',
      email: 'priya@example.com',
      password: 'User@123',
      role: 'user',
      age: 28,
      gender: 'female',
      height: 160,
      weight: 55,
      activityLevel: 'moderate',
      goal: 'maintain',
      dietaryPreference: 'veg'
    });

    // Generate health records for rahul (90 days of data)
    const records = [];
    let weight = 82;
    for (let i = 89; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);

      // Gradual weight loss simulation
      if (i % 3 === 0 && weight > 75) weight -= 0.3;
      const height = 172;
      const bmi = parseFloat((weight / Math.pow(height / 100, 2)).toFixed(2));
      const bmiCategory = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese';

      records.push({
        user: user._id,
        weight: parseFloat(weight.toFixed(1)),
        height,
        bmi,
        bmiCategory,
        heartRate: Math.floor(Math.random() * 20) + 65,
        waterIntake: parseFloat((Math.random() * 1.5 + 1.5).toFixed(1)),
        sleepHours: parseFloat((Math.random() * 2 + 6).toFixed(1)),
        stepsCount: Math.floor(Math.random() * 5000) + 4000,
        recordedAt: date
      });
    }
    await HealthRecord.insertMany(records);

    // Records for Priya (30 days)
    const priyaRecords = [];
    let priyaWeight = 55;
    for (let i = 29; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const height = 160;
      const bmi = parseFloat((priyaWeight / Math.pow(height / 100, 2)).toFixed(2));
      const bmiCategory = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese';

      priyaRecords.push({
        user: user2._id,
        weight: parseFloat(priyaWeight.toFixed(1)),
        height,
        bmi,
        bmiCategory,
        heartRate: Math.floor(Math.random() * 15) + 68,
        waterIntake: 2.5,
        sleepHours: 7.5,
        stepsCount: Math.floor(Math.random() * 3000) + 6000,
        recordedAt: date
      });
    }
    await HealthRecord.insertMany(priyaRecords);

    console.log(`✅ Created users: admin, ${user.email}, ${user2.email}`);
    console.log(`✅ Created ${records.length + priyaRecords.length} health records`);
    console.log('\n📋 Login Credentials:');
    console.log('  Admin: admin@smarthealth.com / Admin@123');
    console.log('  User1: rahul@example.com / User@123');
    console.log('  User2: priya@example.com / User@123');

    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
  }
};

seedData();
