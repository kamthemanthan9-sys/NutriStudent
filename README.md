# NutriStudent

**Smart Campus Nutrition & Schedule** — a full-stack student nutrition tracking, hydration monitoring, BMI/target calculation, and daily schedule web application built with Node.js, Express, MongoDB, and a Tailwind CSS + vanilla JavaScript frontend.

The Express server serves both the frontend static pages and the REST API on the same port (`http://localhost:5000/` by default).

---

## Features

- **Student Authentication & Profiles**: Register and log in with JWT Bearer authentication and `bcryptjs` password hashing. Stores student details (age, gender, height, weight, college, activity level, fitness goal, dietary preference).
- **Automatic BMI, BMR, TDEE & Target Calculation**: Computes BMI category (Underweight / Normal / Overweight / Obese) and personalized daily calorie, protein, carbohydrate, fat, fiber, and water targets using the Mifflin-St Jeor equation whenever a user registers or updates biometrics.
- **Food Database & Search**: Browse, filter (category, vegetarian, weight/diet category, search query, pagination), search by name or ingredients, add custom foods, and get rule-based food recommendations.
- **Daily Meal Logging**: Log foods from the database or create custom food entries under `Breakfast`, `Lunch`, `Snacks`, or `Dinner`, with serving quantity scaling and automatic daily progress aggregation.
- **Water Intake Tracking**: Log water entries (in ml), inspect daily progress against the target (and glass count based on 250 ml/glass), and edit or delete logs.
- **Nutrition Goals Management**: View and customize calorie, macro, fiber, water, fitness goal, and vegetarian preferences, kept in sync between the `NutritionGoal` and `User` collections.
- **Weekly & Monthly Analytics**: 7-day and 30-day nutrition/hydration summaries, active days, averages, and monthly consistency rate.
- **Class Schedule & Standalone Views**: Daily timetable/schedule interface (`schedule.html`, `DailyS.html`, and the schedule tab in `index.html`) persisted in browser `localStorage`, plus dedicated pages for BMI setup, meal logging, nutrition trends, profile, and registration.

---

## Tech Stack

- **Frontend**: HTML5, Vanilla JavaScript, [Tailwind CSS](https://tailwindcss.com/) (CDN), Google Fonts (`Plus Jakarta Sans`), Material Symbols Outlined
- **Backend**: Node.js, Express 4, Mongoose 8, MongoDB
- **Authentication & Middleware**: `jsonwebtoken` (JWT), `bcryptjs`, `cors`, `dotenv`, `morgan`
- **Dev Tooling**: `nodemon`

---

## Project Structure

```text
NutriStudent/
├── index.html                                      # Main SPA (landing, auth, BMI, dashboard, meals, trends, schedule, profile)
├── landing page.html                               # Standalone landing page
├── register.html                                   # Standalone login & sign-up page
├── signup.html                                     # Redirects to register.html?mode=signup
├── BMI.html                                        # Standalone BMI setup page
├── meal.html                                       # Standalone meal logger page
├── nutriTrend.html                                 # Standalone trends page
├── profile.html                                    # Standalone student profile page
├── schedule.html                                   # Standalone schedule & timetable page
├── DailyS.html                                     # Standalone daily schedule page
├── _tmp_index_script.js                            # Extracted/temporary copy of index.html script
├── NutriStudent_Project_Report.docx                # Project report document
├── NutriStudent Final Year Project Presentation.pptx # Final year project presentation
└── backend/
    ├── server.js                                   # Express entry point (API + static frontend)
    ├── package.json                                # Dependencies & npm scripts
    ├── .env.example                                # Environment variable template
    ├── .gitignore                                  # Ignores node_modules, .env, logs
    ├── seeder.js                                   # Seed / destroy sample foods CLI
    ├── config/
    │   └── db.js                                   # Mongoose MongoDB connection helper
    ├── controllers/
    │   ├── authController.js                       # Register, login, getMe
    │   ├── userController.js                       # Get & update student profile
    │   ├── foodController.js                       # CRUD, search & recommendations
    │   ├── nutritionController.js                  # Meal logs & dashboard summary
    │   ├── waterController.js                      # Water intake logs
    │   ├── goalController.js                       # Nutrition goal management
    │   └── progressController.js                   # Weekly & monthly analytics
    ├── data/
    │   ├── sampleFoods.js                          # 26 Indian campus student food items
    │   └── proteinFoods.js                         # 39 high-protein food items
    ├── middleware/
    │   ├── authMiddleware.js                       # JWT Bearer `protect` middleware
    │   └── errorMiddleware.js                      # 404 & global Mongoose/JWT error handler
    ├── models/
    │   ├── User.js
    │   ├── Food.js
    │   ├── NutritionLog.js
    │   ├── WaterLog.js
    │   ├── NutritionGoal.js
    │   └── DailyProgress.js
    ├── routes/
    │   ├── authRoutes.js
    │   ├── userRoutes.js
    │   ├── foodRoutes.js
    │   ├── nutritionRoutes.js
    │   ├── waterRoutes.js
    │   ├── goalRoutes.js
    │   └── progressRoutes.js
    ├── scripts/
    │   └── seedProteinFoods.js                     # Upsert protein food catalog
    └── utils/
        └── calculations.js                         # BMI, BMR, TDEE & daily target formulas
```

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+ recommended)
- [MongoDB](https://www.mongodb.com/) Community Server running locally (or a MongoDB connection URI)

### 1. Install backend dependencies

```bash
cd backend
npm install
```

### 2. Configure environment variables

Copy `backend/.env.example` to `backend/.env` and update the values:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/nutristudent
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRES_IN=30d
CLIENT_URL=http://localhost:5500
```

> **Note:** Never commit `backend/.env` (it is already listed in `backend/.gitignore`).

### 3. Seed the food database

Run from the `backend/` directory while MongoDB is running:

```bash
# Replace Food collection with 26 Indian campus student food items
npm run seed

# Upsert 39 high-protein food items (safe to re-run; keeps existing items)
npm run seed:protein-foods
```

To clear all documents from the `Food` collection:

```bash
npm run seed:destroy
```

### 4. Start the server

```bash
# Development mode (auto-reload with nodemon)
npm run dev

# Production mode
npm start
```

Open **`http://localhost:5000/`** in your browser. Verify the API and database connection at **`http://localhost:5000/api/health`**.

---

## Available npm Scripts (`backend/`)

| Command | Description |
| --- | --- |
| `npm start` | Start the server with `node server.js` |
| `npm run dev` | Start the server with `nodemon server.js` |
| `npm run seed` | Clear `Food` collection and insert `sampleFoods.js` (26 items) |
| `npm run seed:protein-foods` | Upsert `proteinFoods.js` (39 items) without deleting existing foods |
| `npm run seed:destroy` | Delete all documents in the `Food` collection |

---

## Nutrition Calculation Formulas

Implemented in `backend/utils/calculations.js`:

- **BMI**: $\text{weight (kg)} / (\text{height (m)})^2$, rounded to 1 decimal place.
  - `< 18.5`: Underweight
  - `18.5 - 24.9`: Normal (Healthy)
  - `25.0 - 29.9`: Overweight
  - `>= 30.0`: Obese
- **BMR (Mifflin-St Jeor)**: `(10 * weight) + (6.25 * height) - (5 * age) + s`, where `s = +5` for `male` and `s = -161` otherwise (minimum `1200` kcal).
- **TDEE Multipliers**: `sedentary` (`1.2`), `light` (`1.375`), `moderate` (`1.55`), `very_active` (`1.725`), `extra_active` (`1.9`).
- **Fitness Goal Adjustments**:
  - `muscle_gain`: `TDEE + 350` kcal, `2.0 g/kg` protein
  - `fat_loss`: `max(1400, TDEE - 450)` kcal, `1.8 g/kg` protein
  - `maintain_weight` / `healthy_eating` / `improve_nutrition` / `general_fitness`: `TDEE`, `1.6 g/kg` protein
- **Other Daily Targets**:
  - **Fat**: 25% of target calories (at 9 kcal/g)
  - **Carbohydrates**: remaining calories after protein (4 kcal/g) and fat (9 kcal/g), floored at 400 kcal
  - **Fiber**: `14 g` per 1000 kcal
  - **Water**: `max(2000, weight * 35)` ml

---

## REST API Reference

Protected routes require the HTTP header:

```text
Authorization: Bearer <JWT_TOKEN>
```

### Health Check

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server uptime and MongoDB connection status |

### Authentication (`/api/auth`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new student account, create initial `NutritionGoal`, return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate with email/password and return JWT |
| `GET` | `/api/auth/me` | Protected | Return the currently authenticated student |

### User Profile (`/api/users`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/users/profile` | Protected | Get student profile, BMI, and active `NutritionGoal` |
| `PUT` | `/api/users/profile` | Protected | Update profile fields, recalculate BMI/targets, sync `NutritionGoal` |

### Foods (`/api/foods`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/foods` | Public | List foods (query params: `category`, `isVegetarian`, `search`, `weightCategory`, `dietCategory`, `limit`, `page`) |
| `GET` | `/api/foods/recommendations` | Public | Get rule-based food recommendations (query params: `mealType`, `category`) |
| `GET` | `/api/foods/search/:name` | Public | Case-insensitive regex search on food name and ingredients (max 20) |
| `GET` | `/api/foods/:id` | Public | Get a single food item by ID |
| `POST` | `/api/foods` | Public* | Add a new food item |
| `PUT` | `/api/foods/:id` | Protected | Update an existing food item |
| `DELETE` | `/api/foods/:id` | Protected | Delete a food item |

*\*See Implementation Notes below.*

### Nutrition Logs (`/api/nutrition`)

All routes under `/api/nutrition` require authentication.

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/nutrition` | Log consumed food (using `foodId` or `customFood`) and sync `DailyProgress` |
| `GET` | `/api/nutrition/today` | Get today's macro summary and logs grouped by meal type |
| `GET` | `/api/nutrition/dashboard` | Flat daily summary (optional `?date=YYYY-MM-DD`) |
| `GET` | `/api/nutrition/date/:date` | Get macro summary and logs for a specific `YYYY-MM-DD` date |
| `PUT` | `/api/nutrition/:id` | Update meal type, date, or quantity (recalculates macros) |
| `DELETE` | `/api/nutrition/:id` | Delete a meal log entry and re-sync `DailyProgress` |

### Water Intake (`/api/water`)

All routes under `/api/water` require authentication.

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/water` | Log water intake in ml (default `250`, optional `date`) |
| `GET` | `/api/water/today` | Get today's water logs, total ml, percentage, and glass count |
| `GET` | `/api/water/date/:date` | Get water logs and summary for a specific `YYYY-MM-DD` date |
| `PUT` | `/api/water/:id` | Update a water log entry and re-sync `DailyProgress` |
| `DELETE` | `/api/water/:id` | Delete a water log entry and re-sync `DailyProgress` |

### Goals (`/api/goals`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/goals` | Protected | Get active `NutritionGoal` (creates default from user targets if missing) |
| `PUT` | `/api/goals` | Protected | Update targets/preferences and sync to `User` |

### Progress Analytics (`/api/progress`)

All routes under `/api/progress` require authentication.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/progress/weekly` | 7-day breakdown, active days, and averages |
| `GET` | `/api/progress/monthly` | 30-day breakdown, logged days, goals met days, consistency rate, and averages |

---

## MongoDB Collections / Models

- **`User`**: Auth credentials, student info (`age`, `gender`, `height`, `weight`, `college`), `activityLevel`, `fitnessGoal`, `isVegetarian`, computed BMI and daily targets.
- **`Food`**: Nutritional info per serving (`calories`, `protein`, `carbohydrates`, `fat`, `fiber`, `sugar`), `category` (`Breakfast`, `Lunch`, `Dinner`, `Snacks`, `Beverages`, `Dessert`, `Gym Fuel`), `weightCategories`, `dietCategories`, `ingredients`, `imageUrl`, optional `createdBy`.
- **`NutritionLog`**: Per-user consumed food entry indexed by `{ user, date, mealType }` (`YYYY-MM-DD`).
- **`WaterLog`**: Per-user water entry in ml indexed by `{ user, date }`.
- **`NutritionGoal`**: One document per user storing customizable daily targets and preferences.
- **`DailyProgress`**: Cached daily summary per `{ user, date }` (unique) including `isGoalMet` (true when calories are within ±10% of `calorieGoal`).

---

## Implementation Notes

A few current code details worth knowing when developing or deploying:

- **Route protection on foods**: In `backend/routes/foodRoutes.js`, `POST /api/foods` is currently not wrapped with the `protect` middleware even though it is listed under the protected mutation routes comment. Similarly, `GET /api/foods/recommendations` does not attach `protect`, so `req.user` is undefined and default targets are used unless auth middleware is added.
- **CORS configuration**: `backend/server.js` currently uses `cors({ origin: '*' })` and does not read `CLIENT_URL` from `.env`.
- **Frontend/backend endpoint alignment**: `index.html` calls some legacy/unimplemented paths (`/api/user/profile`, `/api/meals`, `/api/schedule`) alongside active backend routes (`/api/auth/login`, `/api/auth/register`, `/api/foods`, `/api/nutrition`, `/api/water`). Schedule data is persisted client-side in `localStorage` (`student_schedule_data`, `student_schedule_lock_meta`).
- **Temporary file**: `_tmp_index_script.js` at the repo root is an extracted copy of the script logic from `index.html`.

---

## License

ISC — NutriStudent Team
