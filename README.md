# 🏥 Smart Health Tracker

> AI-powered full-stack health tracking web application — Final Year Engineering Project

---

## 📋 Table of Contents
1. [Project Overview](#overview)
2. [Tech Stack](#tech-stack)
3. [Project Structure](#project-structure)
4. [Database Schema](#database-schema)
5. [API Documentation](#api-documentation)
6. [Setup Instructions](#setup-instructions)
7. [Deployment Guide](#deployment-guide)
8. [Demo Credentials](#demo-credentials)

---

## 🎯 Overview

Smart Health Tracker is a production-ready full-stack web application that helps users track their health metrics, calculate BMI, visualize trends, and receive AI-powered meal recommendations.

### Features
- ✅ JWT Authentication (Register/Login/Logout)
- ✅ BMI Calculator with history tracking
- ✅ Interactive dashboard with line charts
- ✅ AI meal plan generation (OpenAI + rule-based fallback)
- ✅ Full CRUD on health records
- ✅ Pagination + date/category filtering
- ✅ Smart notifications & health insights
- ✅ PDF health report export
- ✅ Dark/Light mode toggle
- ✅ Responsive design (mobile + desktop)
- ✅ API rate limiting + input validation

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite |
| Styling | Tailwind CSS |
| Charts | Recharts |
| Routing | React Router v6 |
| HTTP | Axios |
| Backend | Node.js + Express.js |
| Database | MongoDB + Mongoose |
| Auth | JWT + bcryptjs |
| Validation | Joi |
| AI | OpenAI API (rule-based fallback) |
| PDF | PDFKit |
| Caching | node-cache |
| Security | Helmet, CORS, Rate Limiting |

---

## 📁 Project Structure

```
smart-health-tracker/
├── backend/
│   ├── config/
│   │   └── database.js          # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js    # Register, Login, Me
│   │   ├── userController.js    # Profile CRUD + Notifications
│   │   ├── healthController.js  # BMI records CRUD + Analytics
│   │   ├── aiController.js      # Meal plan generation
│   │   └── reportController.js  # PDF export
│   ├── middleware/
│   │   ├── auth.js              # JWT protect middleware
│   │   ├── errorHandler.js      # Global error handler
│   │   └── validate.js          # Joi validation schemas
│   ├── models/
│   │   ├── User.js              # User schema
│   │   ├── HealthRecord.js      # BMI log schema
│   │   └── MealPlan.js          # Meal plan schema
│   ├── routes/
│   │   ├── auth.js
│   │   ├── users.js
│   │   ├── health.js
│   │   ├── ai.js
│   │   └── reports.js
│   ├── utils/
│   │   └── seedData.js          # Sample data seeder
│   ├── server.js                # Main entry point
│   ├── package.json
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── shared/
│   │   │       ├── Layout.jsx           # Sidebar + nav
│   │   │       └── NotificationPanel.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx          # Global auth state
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── ProfilePage.jsx
│   │   │   ├── HistoryPage.jsx
│   │   │   └── AISuggestionsPage.jsx
│   │   ├── utils/
│   │   │   ├── api.js                   # Axios instance
│   │   │   └── helpers.js               # BMI utilities
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── postcss.config.js
│
└── README.md
```

---

## 🗄 Database Schema

### Users Collection
```json
{
  "_id": "ObjectId",
  "name": "String (required)",
  "email": "String (unique, required)",
  "password": "String (hashed, select: false)",
  "role": "String (user|admin, default: user)",
  "age": "Number",
  "gender": "String (male|female|other)",
  "height": "Number (cm)",
  "weight": "Number (kg)",
  "activityLevel": "String (sedentary|light|moderate|active|very_active)",
  "goal": "String (weight_loss|weight_gain|maintain)",
  "dietaryPreference": "String (veg|non_veg|vegan)",
  "theme": "String (dark|light, default: dark)",
  "notifications": "[{message, type, read, createdAt}]",
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

### HealthRecords Collection
```json
{
  "_id": "ObjectId",
  "user": "ObjectId (ref: User)",
  "weight": "Number (kg, required)",
  "height": "Number (cm, required)",
  "bmi": "Number (calculated, required)",
  "bmiCategory": "String (Underweight|Normal|Overweight|Obese)",
  "bloodPressure": { "systolic": "Number", "diastolic": "Number" },
  "heartRate": "Number",
  "waterIntake": "Number (liters)",
  "sleepHours": "Number",
  "stepsCount": "Number",
  "notes": "String",
  "recordedAt": "Date (default: now)",
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

### MealPlans Collection
```json
{
  "_id": "ObjectId",
  "user": "ObjectId (ref: User)",
  "bmi": "Number",
  "bmiCategory": "String",
  "goal": "String",
  "dietaryPreference": "String",
  "breakfast": "MealObject",
  "lunch": "MealObject",
  "dinner": "MealObject",
  "snacks": "[MealObject]",
  "totalCalories": "Number",
  "totalProtein": "Number",
  "totalCarbs": "Number",
  "totalFat": "Number",
  "generatedBy": "String (openai|rule_based)",
  "tips": "[String]",
  "cacheKey": "String",
  "generatedAt": "Date"
}
```

---

## 📡 API Documentation

Base URL: `http://[https://smart-health-tracker-2.onrender.com](https://smart-health-tracker-2.onrender.com)/api`

### Authentication

| Method | Endpoint | Auth | Body | Description |
|--------|----------|------|------|-------------|
| POST | `/auth/register` | ❌ | `{name, email, password, confirmPassword}` | Register new user |
| POST | `/auth/login` | ❌ | `{email, password}` | Login, returns JWT |
| GET | `/auth/me` | ✅ | — | Get current user |
| PUT | `/auth/change-password` | ✅ | `{currentPassword, newPassword}` | Change password |

### User Profile

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/users/profile` | ✅ | Get full profile |
| PUT | `/users/profile` | ✅ | Update profile (age, gender, height, weight, etc.) |
| GET | `/users/notifications` | ✅ | Get all notifications |
| PUT | `/users/notifications/read-all` | ✅ | Mark all as read |
| PUT | `/users/notifications/:id/read` | ✅ | Mark one as read |

### Health Records

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/health` | ✅ | Create health record (auto-calculates BMI) |
| GET | `/health` | ✅ | Get all records (paginated, filterable) |
| GET | `/health/analytics` | ✅ | Get analytics + chart data |
| GET | `/health/:id` | ✅ | Get single record |
| PUT | `/health/:id` | ✅ | Update record |
| DELETE | `/health/:id` | ✅ | Delete record |

**Query params for GET /health:**
- `page` (default: 1)
- `limit` (default: 10)
- `startDate` (ISO date)
- `endDate` (ISO date)
- `category` (Underweight|Normal|Overweight|Obese)

**Query params for GET /health/analytics:**
- `days` (default: 30, options: 7|30|90)

### AI Meal Plans

| Method | Endpoint | Auth | Body | Description |
|--------|----------|------|------|-------------|
| POST | `/ai/meal-plan` | ✅ | `{bmi, bmiCategory, goal, dietaryPreference}` | Generate meal plan |
| GET | `/ai/meal-history` | ✅ | — | Get recent meal plans |

### Reports

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/reports/pdf` | ✅ | Download PDF health report |

---

## ⚙️ Setup Instructions

### Prerequisites
- Node.js 18+
- MongoDB Atlas account (or local MongoDB)
- Git

### Step 1: Clone the repository
```bash
git clone https://github.com/yourusername/smart-health-tracker.git
cd smart-health-tracker
```

### Step 2: Set up Backend
```bash
cd backend
npm install

# Copy and configure environment variables
cp .env.example .env
# Edit .env with your MongoDB URI, JWT secret, etc.

# (Optional) Seed with sample data
npm run seed

# Start dev server
npm run dev
```

### Step 3: Set up Frontend
```bash
cd ../frontend
npm install

# Start dev server
npm run dev
```

### Step 4: Open in browser
- Frontend: http://localhost:5173
- Backend API: http://[https://smart-health-tracker-2.onrender.com](https://smart-health-tracker-2.onrender.com)/api/health-check

---

## 🔐 Environment Variables

### Backend `.env`
```env
PORT=5000
NODE_ENV=development

# Get from MongoDB Atlas
MONGODB_URI=mongodb+srv://user:password@cluster.mongodb.net/smart-health-tracker

# Generate a strong random string (32+ chars)
JWT_SECRET=your_super_secret_jwt_key_min_32_characters_long
JWT_EXPIRES_IN=7d

# Optional: only if you want real AI meal plans
OPENAI_API_KEY=sk-your-openai-key

# Your frontend URL
FRONTEND_URL=http://localhost:5173
```

---

## 🚀 Deployment Guide

### Frontend → Vercel

1. Push your code to GitHub
2. Go to [vercel.com](https://vercel.com) → New Project
3. Import your GitHub repo
4. Set **Root Directory** to `frontend`
5. Framework: **Vite**
6. Build Command: `npm run build`
7. Output Directory: `dist`
8. Add Environment Variable:
   - `VITE_API_URL` = your backend URL (e.g. `https://your-api.onrender.com/api`)
9. Deploy!

### Backend → Render

1. Go to [render.com](https://render.com) → New Web Service
2. Connect your GitHub repo
3. Set **Root Directory** to `backend`
4. Build Command: `npm install`
5. Start Command: `npm start`
6. Add all environment variables from `.env`
7. Deploy!

### Database → MongoDB Atlas

1. Create account at [mongodb.com/atlas](https://mongodb.com/atlas)
2. Create a free cluster
3. Create database user with read/write access
4. Add your IP (or 0.0.0.0/0 for all IPs)
5. Get connection string → paste into `MONGODB_URI`

---

## 🧪 Demo Credentials

After running `npm run seed`:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@smarthealth.com | Admin@123 |
| User | rahul@example.com | User@123 |
| User | priya@example.com | User@123 |

---

## 📊 BMI Reference

| Category | BMI Range | Color |
|----------|-----------|-------|
| Underweight | < 18.5 | Blue |
| Normal | 18.5 – 24.9 | Green |
| Overweight | 25 – 29.9 | Yellow |
| Obese | ≥ 30 | Red |

**Formula:** `BMI = weight(kg) / height(m)²`

---

## 🔒 Security Features

- Passwords hashed with bcrypt (12 salt rounds)
- JWT tokens with expiry
- Rate limiting: 100 req/15min globally, 10 req/15min for auth
- Helmet.js security headers
- CORS configured for specific origin
- Input validation with Joi
- MongoDB injection prevention via Mongoose
- Passwords never returned in API responses (`select: false`)

---

## 📄 License

MIT License — Free for educational use.

---

*Built with ❤️ as a Final Year Engineering Project*
