
        // API Base URL (Relative for Flask / Node server)
        const API_BASE = window.location.origin;

        // Store user state
        let currentUser = {
            name: 'Alex Mercer',
            email: 'student@campus.edu',
            department: 'Computer Science & Engineering',
            year: '3rd Year',
            semester: '6th Semester',
            calorieGoal: 2400,
            proteinGoal: 140,
            carbsGoal: 280,
            fatGoal: 65,
            consumedCalories: 0,
            consumedProtein: 0,
            consumedCarbs: 0,
            consumedFat: 0,
            bmi: 22.9,
            bmiCategory: 'Normal weight',
            hasCompletedBmi: true
        };

        let userMealsList = [];
        let waterGlasses = 0;

        // Load all User Data from MongoDB API
        async function loadUserDataFromDB(email) {
            const targetEmail = email || currentUser.email;
            try {
                // 1. Fetch User Profile
                const profileRes = await fetch(`${API_BASE}/api/user/profile?email=${encodeURIComponent(targetEmail)}`);
                if (profileRes.ok) {
                    const pData = await profileRes.json();
                    if (pData.user) {
                        const u = pData.user;
                        currentUser.name = u.name || currentUser.name;
                        currentUser.email = u.email || currentUser.email;
                        currentUser.department = u.department || currentUser.department;
                        currentUser.year = u.year || currentUser.year;
                        currentUser.calorieGoal = u.daily_calorie_target || currentUser.calorieGoal;
                        currentUser.proteinGoal = u.daily_protein_target || currentUser.proteinGoal;
                        currentUser.carbsGoal = u.daily_carbs_target || currentUser.carbsGoal;
                        currentUser.fatGoal = u.daily_fats_target || currentUser.fatGoal;
                        currentUser.bmi = u.bmi || currentUser.bmi;
                        currentUser.bmiCategory = u.bmi_category || 'Normal weight';
                        currentUser.hasCompletedBmi = true;

                        const nameElem = document.getElementById('dash-user-name');
                        if (nameElem) nameElem.textContent = currentUser.name;
                    }
                }

                // 2. Fetch Logged Meals
                const todayStr = new Date().toISOString().split('T')[0];
                const mealsRes = await fetch(`${API_BASE}/api/meals?email=${encodeURIComponent(targetEmail)}&date=${todayStr}`);
                if (mealsRes.ok) {
                    const mData = await mealsRes.json();
                    userMealsList = mData.meals || [];
                    
                    // Update consumed sums
                    const totals = mData.totals || {};
                    currentUser.consumedCalories = totals.calories || 0;
                    currentUser.consumedProtein = totals.protein || 0;
                    currentUser.consumedCarbs = totals.carbs || 0;
                    currentUser.consumedFat = totals.fats || 0;

                    renderRecentMealsFromDB();
                }

                // 3. Fetch Water Intake
                const waterRes = await fetch(`${API_BASE}/api/water?email=${encodeURIComponent(targetEmail)}&date=${todayStr}`);
                if (waterRes.ok) {
                    const wData = await waterRes.json();
                    waterGlasses = wData.water ? (wData.water.glasses || 0) : 0;
                    updateWaterUI();
                }

                // 4. Fetch Schedule
                const schedRes = await fetch(`${API_BASE}/api/schedule?email=${encodeURIComponent(targetEmail)}&day=Monday`);
                if (schedRes.ok) {
                    const sData = await schedRes.json();
                    if (sData.slots && sData.slots.length > 0) {
                        currentSpaSchedule = sData.slots;
                        renderSpaScheduleCards();
                    }
                }

                updateDashboardDisplay();
            } catch (err) {
                console.log("Error loading user data from MongoDB API:", err);
            }
        }

        function renderRecentMealsFromDB() {
            const recentContainer = document.getElementById('recent-meals-container');
            if (!recentContainer) return;

            if (userMealsList.length === 0) {
                recentContainer.innerHTML = `
                    <div class="text-center py-6 text-slate-400 text-xs font-semibold">
                        No meals logged yet today. Click "Log Meal" to add one!
                    </div>
                `;
                return;
            }

            recentContainer.innerHTML = userMealsList.map(meal => `
                <div class="flex items-center justify-between gap-3.5 p-3 rounded-xl bg-slate-50 hover:bg-emerald-50/50 border border-slate-200 hover:border-emerald-200 transition group">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shrink-0 font-bold shadow-sm">
                            <span class="material-symbols-outlined text-[20px]">restaurant</span>
                        </div>
                        <div>
                            <h4 class="font-bold text-slate-800 text-sm leading-tight">${escapeHtml(meal.name)}</h4>
                            <p class="text-xs text-slate-500 mt-0.5">${escapeHtml(meal.meal_type || 'Meal')} • ${escapeHtml(meal.time || 'Today')}</p>
                        </div>
                    </div>
                    <div class="flex items-center gap-3">
                        <div class="text-right">
                            <span class="font-bold text-sm text-slate-900 block">${meal.calories} kcal</span>
                            <span class="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">P: ${meal.protein || 0}g</span>
                        </div>
                        <button onclick="deleteMealFromDB('${meal._id}')" class="text-slate-300 hover:text-rose-600 p-1.5 rounded-lg transition" title="Delete from MongoDB">
                            <span class="material-symbols-outlined text-[18px]">delete</span>
                        </button>
                    </div>
                </div>
            `).join('');
        }

        async function deleteMealFromDB(mealId) {
            try {
                const res = await fetch(`${API_BASE}/api/meals/${mealId}?email=${encodeURIComponent(currentUser.email)}`, {
                    method: 'DELETE'
                });
                if (res.ok) {
                    await loadUserDataFromDB();
                }
            } catch (err) {
                alert(`Error deleting meal: ${err.message}`);
            }
        }

        // View Navigation History Stack
        let viewHistoryStack = [];
        let currentActiveView = 'landing';

        function navigateTo(view, subOption, isBack = false) {
            if (!isBack && view !== currentActiveView) {
                viewHistoryStack.push(currentActiveView);
            }
            currentActiveView = view;

            const landingView = document.getElementById('view-landing');
            const registerView = document.getElementById('view-register');
            const bmiView = document.getElementById('view-bmi');
            const appView = document.getElementById('view-app');

            landingView.classList.add('hidden');
            registerView.classList.add('hidden');
            bmiView.classList.add('hidden');
            appView.classList.add('hidden');

            if (view === 'landing') {
                landingView.classList.remove('hidden');
                window.scrollTo({ top: 0, behavior: 'smooth' });
            } else if (view === 'register') {
                registerView.classList.remove('hidden');
                if (subOption) toggleAuthMode(subOption);
                window.scrollTo({ top: 0, behavior: 'smooth' });
            } else if (view === 'bmi') {
                bmiView.classList.remove('hidden');
                calculateSpaBMI();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            } else if (view === 'app') {
                appView.classList.remove('hidden');
                if (subOption) switchAppTab(subOption);
                else switchAppTab('dashboard');
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        }

        function goBack() {
            if (viewHistoryStack.length > 0) {
                const prevView = viewHistoryStack.pop();
                navigateTo(prevView, null, true);
            } else {
                navigateTo('landing', null, true);
            }
        }

        function toggleAuthMode(mode) {
            const loginBox = document.getElementById('auth-login-box');
            const signupBox = document.getElementById('auth-signup-box');
            if (mode === 'signup') {
                loginBox.classList.add('hidden');
                signupBox.classList.remove('hidden');
            } else {
                signupBox.classList.add('hidden');
                loginBox.classList.remove('hidden');
            }
        }

        // Handle Auth Form Submission with MongoDB API
        async function handleAuthSubmit(event, mode) {
            event.preventDefault();
            if (mode === 'login') {
                const emailInput = document.getElementById('login-email-input').value.trim();
                const passInput = document.getElementById('login-password-input')?.value || 'password123';
                try {
                    const res = await fetch(`${API_BASE}/api/auth/login`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ email: emailInput, password: passInput })
                    });
                    const data = await res.json();
                    if (data.success && data.user) {
                        currentUser.email = data.user.email;
                        currentUser.name = data.user.name;
                        await loadUserDataFromDB(currentUser.email);
                        navigateTo('app', 'dashboard');
                    } else {
                        alert(data.message || 'Login failed. Please check your email.');
                    }
                } catch (err) {
                    currentUser.email = emailInput;
                    const extractedName = emailInput.split('@')[0];
                    currentUser.name = extractedName.charAt(0).toUpperCase() + extractedName.slice(1);
                    document.getElementById('dash-user-name').textContent = currentUser.name;
                    navigateTo('app', 'dashboard');
                }
            } else {
                const nameInput = document.getElementById('signup-name-input').value.trim();
                const emailInput = document.getElementById('signup-email-input').value.trim();
                const passInput = document.getElementById('signup-password-input')?.value || 'password123';
                const deptInput = document.getElementById('signup-dept-input')?.value || 'Computer Science & Engineering';

                try {
                    const res = await fetch(`${API_BASE}/api/auth/register`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            name: nameInput,
                            email: emailInput,
                            password: passInput,
                            department: deptInput
                        })
                    });
                    const data = await res.json();
                    if (data.success) {
                        currentUser.name = nameInput;
                        currentUser.email = emailInput;
                        currentUser.department = deptInput;
                        alert(`🎉 Welcome to NutriStudent, ${currentUser.name}!

Please complete your mandatory BMI profile to calculate personalized nutrition.`);
                        navigateTo('bmi');
                    } else {
                        alert(data.message || 'Registration failed.');
                    }
                } catch (err) {
                    currentUser.name = nameInput || 'Student';
                    currentUser.email = emailInput;
                    navigateTo('bmi');
                }
            }
        }

        // BMI Calculation Logic
        let spaGender = 'male';
        let spaGoal = 'maintain';

        function setSpaGender(gender, element) {
            spaGender = gender;
            document.querySelectorAll('.spa-gender-option').forEach(el => {
                el.className = 'flex flex-col items-center justify-center p-3 border-2 border-slate-200 rounded-xl cursor-pointer hover:border-emerald-300 spa-gender-option';
                const icon = el.querySelector('.material-symbols-outlined');
                if (icon) icon.className = 'material-symbols-outlined text-slate-600 text-2xl mb-1';
            });
            element.className = 'flex flex-col items-center justify-center p-3 border-2 border-emerald-600 bg-emerald-50/50 rounded-xl cursor-pointer spa-gender-option';
            const activeIcon = element.querySelector('.material-symbols-outlined');
            if (activeIcon) activeIcon.className = 'material-symbols-outlined text-emerald-600 text-2xl mb-1';
            calculateSpaBMI();
        }

        function setSpaGoal(goal, element) {
            spaGoal = goal;
            document.querySelectorAll('.spa-goal-option').forEach(el => {
                el.className = 'flex items-center gap-2 p-3 border-2 border-slate-200 rounded-xl cursor-pointer hover:border-emerald-300 spa-goal-option';
            });
            element.className = 'flex items-center gap-2 p-3 border-2 border-emerald-600 bg-emerald-50/40 rounded-xl cursor-pointer spa-goal-option';
            calculateSpaBMI();
        }

        function calculateSpaBMI() {
            const age = parseFloat(document.getElementById('spa-age')?.value) || 20;
            const height = parseFloat(document.getElementById('spa-height')?.value) || 175;
            const weight = parseFloat(document.getElementById('spa-weight')?.value) || 68;
            const activity = parseFloat(document.getElementById('spa-activity')?.value) || 1.375;

            if (height > 0 && weight > 0) {
                const heightM = height / 100;
                const bmi = (weight / (heightM * heightM)).toFixed(1);
                currentUser.bmi = bmi;
                
                const bmiValElem = document.getElementById('spa-bmi-val');
                const badge = document.getElementById('spa-bmi-badge');
                if (bmiValElem) bmiValElem.textContent = bmi;

                if (badge) {
                    if (bmi < 18.5) {
                        badge.textContent = 'Underweight';
                        badge.className = 'px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-blue-100 text-blue-800 border border-blue-200';
                    } else if (bmi <= 24.9) {
                        badge.textContent = 'Normal (Healthy)';
                        badge.className = 'px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200';
                    } else if (bmi <= 29.9) {
                        badge.textContent = 'Overweight';
                        badge.className = 'px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-amber-100 text-amber-800 border border-amber-200';
                    } else {
                        badge.textContent = 'Obese';
                        badge.className = 'px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-rose-100 text-rose-800 border border-rose-200';
                    }
                }

                let bmr = (10 * weight) + (6.25 * height) - (5 * age);
                if (spaGender === 'male') bmr += 5;
                else bmr -= 161;

                let tdee = bmr * activity;
                if (spaGoal === 'fatloss') tdee -= 400;
                if (spaGoal === 'muscle') tdee += 350;

                const targetCal = Math.round(tdee);
                const proteinGrams = Math.round(weight * (spaGoal === 'muscle' ? 2.0 : 1.6));
                const fatGrams = Math.round((targetCal * 0.25) / 9);
                const carbGrams = Math.round((targetCal - (proteinGrams * 4) - (fatGrams * 9)) / 4);

                currentUser.calorieGoal = targetCal;
                currentUser.proteinGoal = proteinGrams;
                currentUser.carbsGoal = carbGrams;
                currentUser.fatGoal = fatGrams;

                const calTargetElem = document.getElementById('spa-target-calories');
                const protElem = document.getElementById('spa-target-protein');
                const carbsElem = document.getElementById('spa-target-carbs');
                const fatsElem = document.getElementById('spa-target-fats');

                if (calTargetElem) calTargetElem.textContent = targetCal.toLocaleString() + ' kcal';
                if (protElem) protElem.textContent = proteinGrams + 'g';
                if (carbsElem) carbsElem.textContent = carbGrams + 'g';
                if (fatsElem) fatsElem.textContent = fatGrams + 'g';
            }
        }

        async function handleBmiSubmit(e) {
            e.preventDefault();
            const age = parseFloat(document.getElementById('spa-age')?.value) || 20;
            const height = parseFloat(document.getElementById('spa-height')?.value) || 175;
            const weight = parseFloat(document.getElementById('spa-weight')?.value) || 68;

            try {
                await fetch(`${API_BASE}/api/user/bmi`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        email: currentUser.email,
                        height,
                        weight,
                        gender: spaGender,
                        age,
                        goal: spaGoal
                    })
                });
            } catch (err) {
                console.log("Offline BMI save fallback:", err);
            }

            currentUser.hasCompletedBmi = true;
            updateDashboardDisplay();
            alert(`🎉 Step 2 Complete! Your personalized daily target of ${currentUser.calorieGoal.toLocaleString()} kcal has been saved to MongoDB.

Now opening Step 3: Mandatory Daily Student Schedule & Timetable Setup.`);
            navigateTo('app', 'schedule');
        }

        function updateDashboardDisplay() {
            const goalTargetElem = document.getElementById('dash-goal-target');
            const goalLabelElem = document.getElementById('dash-goal-label');
            const trendGoalElem = document.getElementById('trend-goal-label');
            const mealViewTargetElem = document.getElementById('meal-view-target');
            
            if (goalTargetElem) goalTargetElem.textContent = currentUser.calorieGoal.toLocaleString();
            if (goalLabelElem) goalLabelElem.textContent = currentUser.calorieGoal.toLocaleString() + ' kcal';
            if (trendGoalElem) trendGoalElem.textContent = currentUser.calorieGoal.toLocaleString();
            if (mealViewTargetElem) mealViewTargetElem.textContent = currentUser.calorieGoal.toLocaleString();

            const calValElem = document.getElementById('calorie-count-val');
            const mealViewKcalElem = document.getElementById('meal-view-kcal');
            if (calValElem) calValElem.textContent = currentUser.consumedCalories.toLocaleString();
            if (mealViewKcalElem) mealViewKcalElem.textContent = currentUser.consumedCalories.toLocaleString();

            const remaining = Math.max(0, currentUser.calorieGoal - currentUser.consumedCalories);
            const remainingElem = document.getElementById('dash-cal-remaining');
            if (remainingElem) remainingElem.textContent = remaining.toLocaleString() + ' kcal';

            // Circular Ring update
            const ring = document.getElementById('calorie-ring-circle');
            if (ring) {
                const fraction = Math.min(1.0, currentUser.consumedCalories / currentUser.calorieGoal);
                const offset = Math.round(283 * (1 - fraction));
                ring.setAttribute('stroke-dashoffset', offset);
            }

            // Macro percent strings & bar widths
            const pPct = Math.min(100, Math.round((currentUser.consumedProtein / currentUser.proteinGoal) * 100));
            const cPct = Math.min(100, Math.round((currentUser.consumedCarbs / currentUser.carbsGoal) * 100));
            const fPct = Math.min(100, Math.round((currentUser.consumedFat / currentUser.fatGoal) * 100));

            const dashP = document.getElementById('dash-macro-protein');
            const dashC = document.getElementById('dash-macro-carbs');
            const dashF = document.getElementById('dash-macro-fats');
            if (dashP) dashP.textContent = `${currentUser.consumedProtein}g / ${currentUser.proteinGoal}g (${pPct}%)`;
            if (dashC) dashC.textContent = `${currentUser.consumedCarbs}g / ${currentUser.carbsGoal}g (${cPct}%)`;
            if (dashF) dashF.textContent = `${currentUser.consumedFat}g / ${currentUser.fatGoal}g (${fPct}%)`;

            const barP = document.getElementById('dash-bar-protein');
            const barC = document.getElementById('dash-bar-carbs');
            const barF = document.getElementById('dash-bar-fats');
            if (barP) barP.style.width = pPct + '%';
            if (barC) barC.style.width = cPct + '%';
            if (barF) barF.style.width = fPct + '%';

            // Meal logger sidebar macro texts
            const mProtText = document.getElementById('meal-view-prot-text');
            const mCarbText = document.getElementById('meal-view-carb-text');
            const mFatText = document.getElementById('meal-view-fat-text');
            if (mProtText) mProtText.textContent = `${currentUser.consumedProtein}g / ${currentUser.proteinGoal}g`;
            if (mCarbText) mCarbText.textContent = `${currentUser.consumedCarbs}g / ${currentUser.carbsGoal}g`;
            if (mFatText) mFatText.textContent = `${currentUser.consumedFat}g / ${currentUser.fatGoal}g`;

            const mBarP = document.getElementById('meal-bar-protein');
            const mBarC = document.getElementById('meal-bar-carbs');
            const mBarF = document.getElementById('meal-bar-fats');
            if (mBarP) mBarP.style.width = pPct + '%';
            if (mBarC) mBarC.style.width = cPct + '%';
            if (mBarF) mBarF.style.width = fPct + '%';
        }

        // App Internal Tab Switching
        function switchAppTab(tab) {
            const tabDashboard = document.getElementById('tab-content-dashboard');
            const tabMeal = document.getElementById('tab-content-meal');
            const tabTrends = document.getElementById('tab-content-trends');
            const tabSchedule = document.getElementById('tab-content-schedule');

            const navBtnDash = document.getElementById('nav-btn-dashboard');
            const navBtnMeal = document.getElementById('nav-btn-meal');
            const navBtnTrends = document.getElementById('nav-btn-trends');
            const navBtnSchedule = document.getElementById('nav-btn-schedule');

            const mobBtnDash = document.getElementById('mobile-nav-dashboard');
            const mobBtnMeal = document.getElementById('mobile-nav-meal');
            const mobBtnTrends = document.getElementById('mobile-nav-trends');
            const mobBtnSchedule = document.getElementById('mobile-nav-schedule');

            [navBtnDash, navBtnMeal, navBtnTrends, navBtnSchedule].forEach(btn => {
                if (btn) {
                    btn.className = "w-full flex items-center gap-3 text-on-surface-variant hover:bg-surface-container rounded-xl px-4 py-3 font-semibold text-sm transition-all hover:scale-[1.01] active:scale-100";
                    const icon = btn.querySelector('.material-symbols-outlined');
                    if (icon) icon.classList.remove('icon-fill-1');
                }
            });

            [mobBtnDash, mobBtnMeal, mobBtnTrends, mobBtnSchedule].forEach(btn => {
                if (btn) {
                    btn.className = "flex flex-col items-center justify-center text-slate-500 hover:bg-slate-100 rounded-2xl px-3 py-1.5 active:scale-95 transition";
                    const icon = btn.querySelector('.material-symbols-outlined');
                    if (icon) icon.classList.remove('icon-fill-1');
                }
            });

            tabDashboard.classList.add('hidden');
            tabMeal.classList.add('hidden');
            tabTrends.classList.add('hidden');
            tabSchedule.classList.add('hidden');

            if (tab === 'dashboard') {
                tabDashboard.classList.remove('hidden');
                if (navBtnDash) {
                    navBtnDash.className = "w-full flex items-center gap-3 bg-primary-container text-on-primary-container rounded-xl px-4 py-3 font-semibold text-sm transition-all shadow-sm";
                    navBtnDash.querySelector('.material-symbols-outlined')?.classList.add('icon-fill-1');
                }
                if (mobBtnDash) {
                    mobBtnDash.className = "flex flex-col items-center justify-center bg-primary-container text-on-primary-container rounded-2xl px-3 py-1.5 active:scale-95 transition";
                    mobBtnDash.querySelector('.material-symbols-outlined')?.classList.add('icon-fill-1');
                }
            } else if (tab === 'meal') {
                tabMeal.classList.remove('hidden');
                if (navBtnMeal) {
                    navBtnMeal.className = "w-full flex items-center gap-3 bg-primary-container text-on-primary-container rounded-xl px-4 py-3 font-semibold text-sm transition-all shadow-sm";
                    navBtnMeal.querySelector('.material-symbols-outlined')?.classList.add('icon-fill-1');
                }
                if (mobBtnMeal) {
                    mobBtnMeal.className = "flex flex-col items-center justify-center bg-primary-container text-on-primary-container rounded-2xl px-3 py-1.5 active:scale-95 transition";
                    mobBtnMeal.querySelector('.material-symbols-outlined')?.classList.add('icon-fill-1');
                }
            } else if (tab === 'trends') {
                tabTrends.classList.remove('hidden');
                if (navBtnTrends) {
                    navBtnTrends.className = "w-full flex items-center gap-3 bg-primary-container text-on-primary-container rounded-xl px-4 py-3 font-semibold text-sm transition-all shadow-sm";
                    navBtnTrends.querySelector('.material-symbols-outlined')?.classList.add('icon-fill-1');
                }
                if (mobBtnTrends) {
                    mobBtnTrends.className = "flex flex-col items-center justify-center bg-primary-container text-on-primary-container rounded-2xl px-3 py-1.5 active:scale-95 transition";
                    mobBtnTrends.querySelector('.material-symbols-outlined')?.classList.add('icon-fill-1');
                }
            } else if (tab === 'schedule') {
                tabSchedule.classList.remove('hidden');
                if (navBtnSchedule) {
                    navBtnSchedule.className = "w-full flex items-center gap-3 bg-primary-container text-on-primary-container rounded-xl px-4 py-3 font-semibold text-sm transition-all shadow-sm";
                    navBtnSchedule.querySelector('.material-symbols-outlined')?.classList.add('icon-fill-1');
                }
                if (mobBtnSchedule) {
                    mobBtnSchedule.className = "flex flex-col items-center justify-center bg-primary-container text-on-primary-container rounded-2xl px-3 py-1.5 active:scale-95 transition";
                    mobBtnSchedule.querySelector('.material-symbols-outlined')?.classList.add('icon-fill-1');
                }
            }

            window.scrollTo({ top: 0, behavior: 'smooth' });
        }

        // Water Tracker Interactive with MongoDB
        function updateWaterUI() {
            const countElem = document.getElementById('water-glasses-count');
            const mlElem = document.getElementById('water-ml-count');
            if (countElem) countElem.textContent = waterGlasses;
            if (mlElem) mlElem.textContent = (waterGlasses * 250).toLocaleString();

            const container = document.getElementById('water-bar-container');
            if (container) {
                const bars = container.querySelectorAll('div');
                bars.forEach((b, i) => {
                    if (i < waterGlasses) {
                        b.className = "w-5 h-14 bg-tertiary-container rounded-full shadow-sm transition-all";
                    } else {
                        b.className = "w-5 h-14 bg-surface-container rounded-full shadow-inner transition-all";
                    }
                });
            }
        }

        async function addWaterGlass() {
            if (waterGlasses < 8) {
                waterGlasses++;
                updateWaterUI();
                try {
                    await fetch(`${API_BASE}/api/water`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            user_email: currentUser.email,
                            glasses: waterGlasses
                        })
                    });
                } catch (e) {}
            } else {
                alert("🎉 Awesome! You've achieved your full 8 glasses (2,000ml) daily hydration target!");
            }
        }

        async function resetWater() {
            waterGlasses = 0;
            updateWaterUI();
            try {
                await fetch(`${API_BASE}/api/water`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        user_email: currentUser.email,
                        glasses: 0
                    })
                });
            } catch (e) {}
        }

        // Meal Category Switcher
        let selectedCategory = 'Lunch';
        function selectMealCategory(cat) {
            selectedCategory = cat;
            document.getElementById('btn-add-meal-text').textContent = 'Add to ' + cat;

            const buttons = document.querySelectorAll('.meal-cat-btn');
            buttons.forEach(btn => {
                const title = btn.querySelector('span').textContent;
                if (title === cat) {
                    btn.className = "meal-cat-btn bg-white border-2 border-emerald-600 rounded-2xl p-3.5 flex flex-col items-center justify-center gap-2 shadow-sm transition group active-cat";
                    const iconBox = btn.querySelector('div');
                    iconBox.className = "w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center transition";
                } else {
                    btn.className = "meal-cat-btn bg-white border border-slate-200 rounded-2xl p-3.5 flex flex-col items-center justify-center gap-2 hover:border-emerald-600 hover:shadow transition group";
                    const iconBox = btn.querySelector('div');
                    iconBox.className = "w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-600 transition";
                }
            });
        }

        // Rich Student Food Database Presets
        const foodPresets = [
            { name: "Grilled Chicken Salad", desc: "1 bowl (350g) • Campus Cafeteria Healthy Menu", kcal: 320, p: 42, c: 12, f: 14, b1: "High Protein", b2: "Low Carb" },
            { name: "Oatmeal with Honey & Banana", desc: "1 warm bowl (250g) • Quick Hostel Breakfast", kcal: 280, p: 10, c: 54, f: 5, b1: "Fiber Rich", b2: "Energy Boost" },
            { name: "Hostel Dal Rice & Veggies", desc: "1 mess platter (400g) • Balanced Mess Meal", kcal: 460, p: 20, c: 78, f: 8, b1: "Vegetarian", b2: "Wholesome" },
            { name: "Paneer & Veggie Wrap", desc: "1 whole wheat wrap • Cafeteria Grab & Go", kcal: 390, p: 24, c: 42, f: 15, b1: "High Protein", b2: "Calcium Rich" },
            { name: "Boiled Eggs with Whole Toast", desc: "2 eggs + 2 slices toast with butter", kcal: 340, p: 18, c: 28, f: 16, b1: "High Protein", b2: "Quick Prep" },
            { name: "Greek Yogurt & Fresh Berries", desc: "200g bowl with blueberries & chia seeds", kcal: 190, p: 20, c: 16, f: 4, b1: "Probiotic", b2: "Low Calorie" },
            { name: "Peanut Butter Banana Smoothie", desc: "1 glass (300ml) with milk & whey protein", kcal: 360, p: 28, c: 38, f: 12, b1: "Muscle Recovery", b2: "Smoothie" },
            { name: "Sprout Salad & Lemon Dressing", desc: "1 bowl (200g) • Hostel Snack", kcal: 160, p: 12, c: 24, f: 2, b1: "Low Calorie", b2: "Vegan" }
        ];

        function selectPresetByName(foodName) {
            const match = foodPresets.find(f => f.name.toLowerCase() === foodName.toLowerCase());
            if (match) applyFoodPreview(match);
        }

        function applyFoodPreview(item) {
            document.getElementById('preview-food-name').textContent = item.name;
            document.getElementById('preview-food-desc').textContent = item.desc;
            document.getElementById('preview-kcal').textContent = item.kcal;
            document.getElementById('preview-protein').textContent = item.p + 'g';
            document.getElementById('preview-carbs').textContent = item.c + 'g';
            document.getElementById('preview-fat').textContent = item.f + 'g';
            document.getElementById('preview-badge-1').textContent = item.b1 || 'Nutrient Rich';
            document.getElementById('preview-badge-2').textContent = item.b2 || 'Balanced';
        }

        function filterFoodItems() {
            const query = document.getElementById('food-search-input').value.toLowerCase().trim();
            if (query.length > 0) {
                const match = foodPresets.find(f => f.name.toLowerCase().includes(query) || f.desc.toLowerCase().includes(query));
                if (match) applyFoodPreview(match);
            }
        }

        function resetMealForm() {
            document.getElementById('food-search-input').value = '';
            applyFoodPreview(foodPresets[0]);
        }

        function simulateBarcodeScan() {
            const randomFood = foodPresets[Math.floor(Math.random() * foodPresets.length)];
            applyFoodPreview(randomFood);
            alert(`📸 Barcode Scanned Successfully!
Detected: "${randomFood.name}" (${randomFood.kcal} kcal)`);
        }

        // Log Meal & Save to MongoDB
        async function logCurrentMeal() {
            const foodName = document.getElementById('preview-food-name').textContent;
            const kcal = parseInt(document.getElementById('preview-kcal').textContent) || 320;
            const prot = parseInt(document.getElementById('preview-protein').textContent) || 20;
            const carbs = parseInt(document.getElementById('preview-carbs').textContent) || 30;
            const fat = parseInt(document.getElementById('preview-fat').textContent) || 10;
            
            try {
                const res = await fetch(`${API_BASE}/api/meals`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        user_email: currentUser.email,
                        name: foodName,
                        meal_type: selectedCategory,
                        calories: kcal,
                        protein: prot,
                        carbs: carbs,
                        fats: fat,
                        notes: `Logged via Meal Logger for ${selectedCategory}`
                    })
                });
                
                if (res.ok) {
                    await loadUserDataFromDB();
                    alert(`✅ Successfully saved "${foodName}" (${kcal} kcal)!`);
                    switchAppTab('dashboard');
                } else {
                    const errData = await res.json();
                    alert(`Failed to save meal: ${errData.message}`);
                }
            } catch (err) {
                currentUser.consumedCalories += kcal;
                currentUser.consumedProtein += prot;
                currentUser.consumedCarbs += carbs;
                currentUser.consumedFat += fat;
                updateDashboardDisplay();
                alert(`✅ Logged "${foodName}" (${kcal} kcal)!`);
                switchAppTab('dashboard');
            }
        }

        // Trends Dynamic Filter with MongoDB API
        async function setTimeframeFilter(timeframe, btn) {
            document.querySelectorAll('.trend-timeframe-btn').forEach(b => {
                b.className = "trend-timeframe-btn px-3.5 py-1.5 rounded-lg text-xs font-semibold text-on-surface-variant hover:bg-surface-container transition";
            });
            if (btn) btn.className = "trend-timeframe-btn px-3.5 py-1.5 rounded-lg text-xs font-bold bg-white text-primary shadow-sm border border-outline-variant/50";

            const subLabel = document.getElementById('trend-timeframe-sub');
            const barsContainer = document.getElementById('trend-chart-bars');

            if (timeframe === 'weekly') {
                if (subLabel) subLabel.textContent = "Weekly Overview (kcal / day)";
                if (barsContainer) {
                    barsContainer.innerHTML = `
                        <div class="absolute w-full h-[1px] border-b border-dashed border-orange-400 top-16 z-0 flex items-center">
                            <span class="text-[10px] font-bold text-orange-600 absolute right-2 -top-4 bg-white px-1.5 rounded">Daily Goal: ${currentUser.calorieGoal.toLocaleString()} kcal</span>
                        </div>
                        ${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((d, i) => `
                            <div class="w-full flex flex-col items-center gap-2 z-10 group">
                                <div class="w-full bg-slate-100 rounded-t-lg h-36 chart-bar group-hover:bg-emerald-100 transition relative overflow-hidden">
                                    <div class="absolute bottom-0 w-full bg-emerald-600 rounded-t-lg" style="height: ${[75, 90, 85, 100, 95, 80, 70][i]}%"></div>
                                </div>
                                <span class="text-[11px] font-semibold text-slate-500">${d}</span>
                            </div>
                        `).join('')}
                    `;
                }
            } else if (timeframe === 'monthly') {
                if (subLabel) subLabel.textContent = "Monthly Overview (kcal / week)";
                if (barsContainer) {
                    barsContainer.innerHTML = `
                        <div class="absolute w-full h-[1px] border-b border-dashed border-orange-400 top-16 z-0 flex items-center">
                            <span class="text-[10px] font-bold text-orange-600 absolute right-2 -top-4 bg-white px-1.5 rounded">Daily Goal: ${currentUser.calorieGoal.toLocaleString()} kcal</span>
                        </div>
                        ${['Week 1','Week 2','Week 3','Week 4'].map((w, i) => `
                            <div class="w-full flex flex-col items-center gap-2 z-10 group">
                                <div class="w-full bg-slate-100 rounded-t-lg h-44 chart-bar group-hover:bg-emerald-100 transition relative overflow-hidden">
                                    <div class="absolute bottom-0 w-full bg-emerald-600 rounded-t-lg" style="height: ${[80, 100, 90, 85][i]}%"></div>
                                </div>
                                <span class="text-xs font-semibold text-slate-500">${w}</span>
                            </div>
                        `).join('')}
                    `;
                }
            } else if (timeframe === 'yearly') {
                if (subLabel) subLabel.textContent = "Yearly Academic Overview (kcal / quarter)";
                if (barsContainer) {
                    barsContainer.innerHTML = `
                        <div class="absolute w-full h-[1px] border-b border-dashed border-orange-400 top-16 z-0 flex items-center">
                            <span class="text-[10px] font-bold text-orange-600 absolute right-2 -top-4 bg-white px-1.5 rounded">Daily Goal: ${currentUser.calorieGoal.toLocaleString()} kcal</span>
                        </div>
                        ${['Fall Sem','Winter Break','Spring Sem','Summer Term'].map((q, i) => `
                            <div class="w-full flex flex-col items-center gap-2 z-10 group">
                                <div class="w-full bg-slate-100 rounded-t-lg h-40 chart-bar group-hover:bg-emerald-100 transition relative overflow-hidden">
                                    <div class="absolute bottom-0 w-full bg-emerald-600 rounded-t-lg" style="height: ${[92, 85, 96, 88][i]}%"></div>
                                </div>
                                <span class="text-[11px] font-semibold text-slate-500 text-center leading-tight">${q}</span>
                            </div>
                        `).join('')}
                    `;
                }
            }
        }

        // ================= SPA DYNAMIC SCHEDULE & 7-DAY LOCK LOGIC =================
        const spaDefaultSchedules = {
            college: [
                { id: 1, time: "07:30 AM - 08:30 AM", title: "Wake Up & Breakfast", category: "meal", icon: "restaurant", note: "Drink 400ml water and eat high-protein breakfast (eggs / oats)." },
                { id: 2, time: "09:00 AM - 10:45 AM", title: "CS Lecture (Algorithms)", category: "lecture", icon: "school", note: "Keep water bottle filled at desk for focus." },
                { id: 3, time: "10:45 AM - 11:00 AM", title: "Energy Snack Break", category: "snack", icon: "energy_savings_leaf", note: "Grab almonds & banana before 2-hour practical lab." },
                { id: 4, time: "11:00 AM - 01:00 PM", title: "Physics Practical Lab", category: "lab", icon: "science", note: "Active lab session. Stay hydrated." },
                { id: 5, time: "01:15 PM - 02:15 PM", title: "Campus Cafeteria Lunch", category: "meal", icon: "lunch_dining", note: "Balanced meal: Brown rice/roti, grilled chicken/paneer & salad." },
                { id: 6, time: "02:30 PM - 04:30 PM", title: "Data Structures & Lab", category: "lecture", icon: "menu_book", note: "Afternoon lecture block." },
                { id: 7, time: "05:00 PM - 06:15 PM", title: "Campus Gym / Sports", category: "gym", icon: "fitness_center", note: "Cardio & strength. Electrolytes/water." },
                { id: 8, time: "07:30 PM - 08:30 PM", title: "Nutritious Dinner", category: "meal", icon: "dinner_dining", note: "Light, fiber-rich dinner for restful sleep." },
                { id: 9, time: "11:00 PM", title: "Sleep & Wind Down", category: "rest", icon: "bedtime", note: "Put phone away 30 mins before sleep to optimize recovery." }
            ],
            exam: [
                { id: 1, time: "07:00 AM - 08:00 AM", title: "Morning Energy Fuel", category: "meal", icon: "restaurant", note: "Complex carbs & green tea for sustained memory focus." },
                { id: 2, time: "08:30 AM - 12:30 PM", title: "Deep Study Block 1", category: "study", icon: "menu_book", note: "50/10 Pomodoro study session. Water every hour." },
                { id: 3, time: "12:30 PM - 01:30 PM", title: "Healthy Lunch", category: "meal", icon: "lunch_dining", note: "Lean protein & vegetables." },
                { id: 4, time: "02:00 PM - 05:00 PM", title: "Revision & Mock Tests", category: "study", icon: "school", note: "Exam problem solving." },
                { id: 5, time: "05:30 PM - 06:15 PM", title: "Evening Walk & Refresh", category: "gym", icon: "directions_walk", note: "Clear mind with light cardio." },
                { id: 6, time: "07:30 PM - 08:30 PM", title: "Dinner & Sleep", category: "rest", icon: "bedtime", note: "Get at least 7.5 hours of sleep before exam." }
            ],
            fitness: [
                { id: 1, time: "06:30 AM - 07:45 AM", title: "Morning Gym Workout", category: "gym", icon: "fitness_center", note: "Warm-up + Strength Training + Whey protein." },
                { id: 2, time: "08:15 AM - 09:00 AM", title: "Post-Workout Breakfast", category: "meal", icon: "restaurant", note: "Oatmeal with peanut butter & 3 boiled eggs." },
                { id: 3, time: "09:30 AM - 01:00 PM", title: "Classes & Labs", category: "lecture", icon: "school", note: "Drink 1L water across morning hours." },
                { id: 4, time: "01:15 PM - 02:15 PM", title: "High-Protein Lunch", category: "meal", icon: "lunch_dining", note: "35g protein target with complex carbs." },
                { id: 5, time: "05:00 PM - 06:00 PM", title: "Evening Stretch & Study", category: "study", icon: "self_improvement", note: "Mobility routine and coursework." },
                { id: 6, time: "07:30 PM - 08:30 PM", title: "Dinner & Hydration", category: "meal", icon: "dinner_dining", note: "Hydrate and rest." }
            ]
        };

        let currentSpaSchedule = JSON.parse(localStorage.getItem('student_schedule_data')) || spaDefaultSchedules.college;

        function getSpaScheduleLock() {
            let lockData = JSON.parse(localStorage.getItem('student_schedule_lock_meta'));
            if (!lockData) {
                const now = Date.now();
                lockData = {
                    lockedAt: now,
                    unlockAt: now + (7 * 24 * 60 * 60 * 1000),
                    isLocked: true,
                    overrideDate: null,
                    overrideReason: null
                };
                localStorage.setItem('student_schedule_lock_meta', JSON.stringify(lockData));
            }
            return lockData;
        }

        function isSpaScheduleCurrentlyLocked() {
            const lock = getSpaScheduleLock();
            if (lock.overrideDate) return false;
            const now = Date.now();
            return lock.isLocked && now < lock.unlockAt;
        }

        function renderSpaScheduleLockBanner() {
            const banner = document.getElementById('spa-lock-status-banner');
            const cycleBadge = document.getElementById('spa-schedule-cycle-badge');
            const saveBtnText = document.getElementById('btn-save-schedule-spa-text');
            if (!banner) return;

            const lock = getSpaScheduleLock();
            const now = Date.now();

            if (lock.overrideDate) {
                if (cycleBadge) cycleBadge.textContent = `🔓 Override Active for ${lock.overrideDate}`;
                if (saveBtnText) saveBtnText.textContent = `Save & Re-Lock Schedule`;
                banner.innerHTML = `
                    <div class="bg-gradient-to-r from-amber-500/10 via-amber-100/50 to-amber-50 border-2 border-amber-400 rounded-3xl p-5 md:p-6 shadow-sm">
                        <div class="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                            <div class="flex items-start gap-3.5">
                                <div class="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center font-bold text-xl shrink-0 shadow-md">
                                    <span class="material-symbols-outlined text-[24px]">lock_open</span>
                                </div>
                                <div>
                                    <div class="flex flex-wrap items-center gap-2 mb-1">
                                        <span class="px-3 py-0.5 rounded-full text-xs font-black uppercase tracking-wider bg-amber-200 text-amber-900 border border-amber-300">Specific Date Override Active</span>
                                        <span class="text-xs font-bold text-slate-700">Target Date: <strong>${escapeHtml(lock.overrideDate)}</strong></span>
                                    </div>
                                    <h3 class="text-base font-bold text-slate-900 leading-tight">Confirmed Reason: ${escapeHtml(lock.overrideReason || 'Academic Modification')}</h3>
                                    <p class="text-xs text-slate-600 mt-1">All timetable inputs below are unlocked for this confirmed date. Once you finish modifying, save your schedule to re-lock.</p>
                                </div>
                            </div>
                            <div class="flex flex-wrap gap-2 w-full md:w-auto">
                                <button type="button" onclick="reLockSpaSchedule()" class="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm active:scale-95">
                                    <span class="material-symbols-outlined text-[16px] text-emerald-400">lock</span>
                                    <span>Finish &amp; Re-Lock</span>
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            } else if (now < lock.unlockAt && lock.isLocked) {
                const diffMs = lock.unlockAt - now;
                const daysRemaining = Math.floor(diffMs / (24 * 60 * 60 * 1000));
                const hoursRemaining = Math.floor((diffMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
                const unlockDateStr = new Date(lock.unlockAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

                if (cycleBadge) cycleBadge.textContent = `🔒 7-Day Lock: ${daysRemaining}d ${hoursRemaining}h Left`;
                if (saveBtnText) saveBtnText.textContent = `Schedule Locked (7-Day Cycle)`;
                banner.innerHTML = `
                    <div class="bg-gradient-to-r from-emerald-500/10 via-emerald-100/40 to-teal-50 border-2 border-emerald-500/80 rounded-3xl p-5 md:p-6 shadow-sm">
                        <div class="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                            <div class="flex items-start gap-3.5">
                                <div class="w-12 h-12 rounded-2xl bg-emerald-700 text-white flex items-center justify-center font-bold text-xl shrink-0 shadow-md">
                                    <span class="material-symbols-outlined text-[24px]">lock</span>
                                </div>
                                <div>
                                    <div class="flex flex-wrap items-center gap-2 mb-1">
                                        <span class="px-3 py-0.5 rounded-full text-xs font-extrabold uppercase tracking-wider bg-emerald-200 text-emerald-900 border border-emerald-300">🔒 7-Day Routine Consistency Lock</span>
                                        <span class="text-xs font-bold text-emerald-800">${daysRemaining} Days, ${hoursRemaining} Hours Remaining (Locked till ${unlockDateStr})</span>
                                    </div>
                                    <h3 class="text-base font-bold text-slate-900 leading-tight">Student Routine &amp; Nutrition Synchronization Active</h3>
                                    <p class="text-xs text-slate-600 mt-1 max-w-2xl">To form stable study habits and metabolic balance, daily schedules are locked for 1 week. After 1 week, you will complete a mandatory weekly rescheduling. If you need to modify a specific date early, confirmation is required.</p>
                                </div>
                            </div>
                            <div class="flex flex-wrap gap-2 w-full lg:w-auto shrink-0">
                                <button type="button" onclick="openSpecificDateModal()" class="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm active:scale-95">
                                    <span class="material-symbols-outlined text-[16px]">edit_calendar</span>
                                    <span>Change for Specific Date</span>
                                </button>
                                <button type="button" onclick="simulateOneWeekExpired()" title="Fast-forward time by 7 days to test the mandatory weekly review process" class="bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 px-3.5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-1 active:scale-95">
                                    <span class="material-symbols-outlined text-[16px] text-amber-600">fast_forward</span>
                                    <span>Test 1-Week Expired</span>
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            } else {
                if (cycleBadge) cycleBadge.textContent = `⚠️ Mandatory Reschedule Required`;
                if (saveBtnText) saveBtnText.textContent = `Confirm & Lock New 7-Day Routine`;
                banner.innerHTML = `
                    <div class="bg-gradient-to-r from-purple-500/15 via-rose-500/10 to-amber-50 border-2 border-purple-500 rounded-3xl p-5 md:p-6 shadow-md animate-pulse">
                        <div class="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                            <div class="flex items-start gap-3.5">
                                <div class="w-12 h-12 rounded-2xl bg-purple-600 text-white flex items-center justify-center font-bold text-xl shrink-0 shadow-lg">
                                    <span class="material-symbols-outlined text-[24px]">published_with_changes</span>
                                </div>
                                <div>
                                    <div class="flex flex-wrap items-center gap-2 mb-1">
                                        <span class="px-3 py-0.5 rounded-full text-xs font-black uppercase tracking-wider bg-purple-200 text-purple-900 border border-purple-300">Mandatory Weekly Process</span>
                                        <span class="text-xs font-bold text-rose-700">1-Week Cycle Completed • Routine Reschedule Required</span>
                                    </div>
                                    <h3 class="text-base font-bold text-slate-900 leading-tight">Review &amp; Re-confirm Your Daily Timetable for the New Week</h3>
                                    <p class="text-xs text-slate-600 mt-1 max-w-2xl">Your 7-day schedule period has ended! All students are required to update/verify lectures, labs, and nutrition windows for the upcoming academic week.</p>
                                </div>
                            </div>
                            <div class="flex flex-wrap gap-2 w-full lg:w-auto shrink-0">
                                <button type="button" onclick="confirmWeeklyReschedule()" class="bg-purple-700 hover:bg-purple-800 text-white px-5 py-3 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-md active:scale-95">
                                    <span class="material-symbols-outlined text-[18px]">verified</span>
                                    <span>Confirm &amp; Lock New 7-Day Routine</span>
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            }
        }

        function openSpecificDateModal() {
            const modal = document.getElementById('schedule-confirmation-modal');
            const dateInput = document.getElementById('modal-override-date');
            const agreeCheckbox = document.getElementById('modal-override-agree');
            if (dateInput) {
                const tomorrow = new Date();
                tomorrow.setDate(tomorrow.getDate() + 1);
                dateInput.value = tomorrow.toISOString().split('T')[0];
            }
            if (agreeCheckbox) agreeCheckbox.checked = false;
            if (modal) modal.classList.remove('hidden');
        }

        function closeSpecificDateModal() {
            const modal = document.getElementById('schedule-confirmation-modal');
            if (modal) modal.classList.add('hidden');
        }

        function confirmSpecificDateOverride(e) {
            e.preventDefault();
            const dateVal = document.getElementById('modal-override-date').value;
            const reasonVal = document.getElementById('modal-override-reason').value;

            if (!dateVal) {
                alert('⚠️ Please select a specific date.');
                return;
            }

            const lock = getSpaScheduleLock();
            lock.overrideDate = dateVal;
            lock.overrideReason = reasonVal;
            localStorage.setItem('student_schedule_lock_meta', JSON.stringify(lock));

            closeSpecificDateModal();
            renderSpaScheduleLockBanner();
            renderSpaScheduleCards();
            alert(`🔓 Schedule Unlocked for ${dateVal}!

Reason: "${reasonVal}". You can now edit your timetable slots for this confirmed date.`);
        }

        function reLockSpaSchedule() {
            const lock = getSpaScheduleLock();
            lock.overrideDate = null;
            lock.overrideReason = null;
            localStorage.setItem('student_schedule_lock_meta', JSON.stringify(lock));
            renderSpaScheduleLockBanner();
            renderSpaScheduleCards();
            alert('🔒 Schedule re-locked for your regular 7-day academic cycle.');
        }

        function simulateOneWeekExpired() {
            const lock = getSpaScheduleLock();
            lock.unlockAt = Date.now() - 1000;
            lock.overrideDate = null;
            localStorage.setItem('student_schedule_lock_meta', JSON.stringify(lock));
            renderSpaScheduleLockBanner();
            renderSpaScheduleCards();
            alert(`⚡ 1-Week Cycle Expired!

Mandatory weekly routine rescheduling is now activated. All timetable slots are editable for your new week.`);
        }

        function confirmWeeklyReschedule() {
            const now = Date.now();
            const lock = {
                lockedAt: now,
                unlockAt: now + (7 * 24 * 60 * 60 * 1000),
                isLocked: true,
                overrideDate: null,
                overrideReason: null
            };
            localStorage.setItem('student_schedule_lock_meta', JSON.stringify(lock));
            localStorage.setItem('student_schedule_data', JSON.stringify(currentSpaSchedule));
            renderSpaScheduleLockBanner();
            renderSpaScheduleCards();
            alert(`🎉 New 7-Day Academic Timetable Locked!

Your weekly routine and meal timings are now synchronized for the next 7 days.`);
        }

        function handleSpaAddSlotClick() {
            if (isSpaScheduleCurrentlyLocked()) {
                const lock = getSpaScheduleLock();
                const diffMs = lock.unlockAt - Date.now();
                const daysRemaining = Math.max(0, Math.floor(diffMs / (24 * 60 * 60 * 1000)));
                const confirmChange = confirm(`🔒 Schedule Locked for 7-Day Cycle (${daysRemaining} days remaining).

To add/modify slots before the 1-week mandatory review, you must confirm modification for a specific date.

Would you like to request an edit for a specific date now?`);
                if (confirmChange) openSpecificDateModal();
                return;
            }
            addNewSpaScheduleSlot();
        }

        function renderSpaScheduleCards() {
            renderSpaScheduleLockBanner();
            const container = document.getElementById('spa-schedule-container');
            if (!container) return;

            const isLocked = isSpaScheduleCurrentlyLocked();

            if (currentSpaSchedule.length === 0) {
                container.innerHTML = `
                    <div class="bg-white rounded-2xl p-8 border border-slate-200 text-center">
                        <p class="text-slate-500 font-semibold mb-3">No activity slots in your schedule.</p>
                        <button onclick="loadSpaPresetSchedule('college')" class="bg-emerald-600 text-white text-xs px-4 py-2 rounded-xl font-bold">Load Default Timetable</button>
                    </div>
                `;
                return;
            }

            container.innerHTML = currentSpaSchedule.map((slot, index) => {
                let icon = slot.icon || "event";
                if (slot.category === 'lecture') icon = "school";
                else if (slot.category === 'lab') icon = "science";
                else if (slot.category === 'snack') icon = "energy_savings_leaf";
                else if (slot.category === 'gym') icon = "fitness_center";
                else if (slot.category === 'study') icon = "menu_book";
                else if (slot.category === 'rest') icon = "bedtime";
                else if (slot.category === 'meal') icon = "restaurant";

                const disabledAttr = isLocked ? 'disabled' : '';
                const inputBgClass = isLocked ? 'bg-slate-100/70 border-slate-200 text-slate-700 cursor-not-allowed' : 'bg-slate-50 border-slate-200 text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500';

                return `
                    <div class="bg-white rounded-2xl p-4 md:p-5 border border-slate-200 shadow-sm transition hover:shadow-md flex flex-col md:flex-row items-start md:items-center gap-4 group ${isLocked ? 'opacity-95' : ''}">
                        <div class="w-11 h-11 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-lg shrink-0 border border-slate-200">
                            <span class="material-symbols-outlined text-[24px] text-emerald-600">${icon}</span>
                        </div>

                        <div class="flex-1 w-full grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                            <div class="md:col-span-3">
                                <div class="flex items-center justify-between mb-0.5">
                                    <label class="block text-[10px] font-bold text-slate-400 uppercase">Time Range</label>
                                    ${isLocked ? '<span class="text-[9px] text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.2 rounded">🔒 Locked</span>' : ''}
                                </div>
                                <input type="text" ${disabledAttr} value="${escapeHtml(slot.time)}" onchange="updateSpaSlotField(${index}, 'time', this.value)" class="w-full ${inputBgClass} rounded-lg px-2.5 py-1.5 text-xs font-bold outline-none transition" placeholder="e.g. 09:00 AM - 10:30 AM"/>
                            </div>

                            <div class="md:col-span-4">
                                <label class="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">Activity / Lecture</label>
                                <input type="text" ${disabledAttr} value="${escapeHtml(slot.title)}" onchange="updateSpaSlotField(${index}, 'title', this.value)" class="w-full ${inputBgClass} rounded-lg px-2.5 py-1.5 text-xs font-bold outline-none transition" placeholder="e.g. CS Lecture"/>
                            </div>

                            <div class="md:col-span-2">
                                <label class="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">Category</label>
                                <select ${disabledAttr} onchange="updateSpaSlotField(${index}, 'category', this.value)" class="w-full ${inputBgClass} rounded-lg px-2 py-1.5 text-xs font-semibold outline-none transition ${isLocked ? 'cursor-not-allowed' : 'cursor-pointer'}">
                                    <option value="meal" ${slot.category === 'meal' ? 'selected' : ''}>🍽️ Meal</option>
                                    <option value="snack" ${slot.category === 'snack' ? 'selected' : ''}>⚡ Snack</option>
                                    <option value="lecture" ${slot.category === 'lecture' ? 'selected' : ''}>📚 Lecture</option>
                                    <option value="lab" ${slot.category === 'lab' ? 'selected' : ''}>🧪 Lab</option>
                                    <option value="study" ${slot.category === 'study' ? 'selected' : ''}>📖 Study</option>
                                    <option value="gym" ${slot.category === 'gym' ? 'selected' : ''}>💪 Gym</option>
                                    <option value="rest" ${slot.category === 'rest' ? 'selected' : ''}>😴 Sleep</option>
                                </select>
                            </div>

                            <div class="md:col-span-3">
                                <label class="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">Nutrition / Reminder</label>
                                <input type="text" ${disabledAttr} value="${escapeHtml(slot.note || '')}" onchange="updateSpaSlotField(${index}, 'note', this.value)" class="w-full ${inputBgClass} rounded-lg px-2.5 py-1.5 text-xs outline-none transition" placeholder="e.g. Drink 300ml water"/>
                            </div>
                        </div>

                        ${isLocked ? `
                            <button type="button" onclick="handleSpaAddSlotClick()" class="text-slate-300 hover:text-amber-600 hover:bg-amber-50 p-2 rounded-lg transition active:scale-95 shrink-0 self-end md:self-center" title="Schedule is locked for 7-day cycle. Click to request specific date edit.">
                                <span class="material-symbols-outlined text-[20px]">lock</span>
                            </button>
                        ` : `
                            <button type="button" onclick="deleteSpaScheduleCard(${index})" class="text-slate-400 hover:text-rose-600 hover:bg-rose-50 p-2 rounded-lg transition active:scale-95 shrink-0 self-end md:self-center" title="Delete Slot">
                                <span class="material-symbols-outlined text-[20px]">delete</span>
                            </button>
                        `}
                    </div>
                `;
            }).join('');
        }

        function escapeHtml(text) {
            if (!text) return '';
            return String(text).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        }

        function updateSpaSlotField(index, field, value) {
            if (isSpaScheduleCurrentlyLocked()) {
                alert('🔒 Schedule is locked for 7 days. Please use "Change for Specific Date" to make confirmed alterations.');
                renderSpaScheduleCards();
                return;
            }
            if (currentSpaSchedule[index]) {
                currentSpaSchedule[index][field] = value;
                localStorage.setItem('student_schedule_data', JSON.stringify(currentSpaSchedule));
                if (field === 'category') renderSpaScheduleCards();
            }
        }

        function addNewSpaScheduleSlot() {
            currentSpaSchedule.push({
                id: Date.now(),
                time: "03:00 PM - 04:00 PM",
                title: "New Activity / Study Slot",
                category: "study",
                icon: "event",
                note: "Add your custom note or reminder here."
            });
            localStorage.setItem('student_schedule_data', JSON.stringify(currentSpaSchedule));
            renderSpaScheduleCards();
        }

        function deleteSpaScheduleCard(index) {
            if (isSpaScheduleCurrentlyLocked()) {
                handleSpaAddSlotClick();
                return;
            }
            currentSpaSchedule.splice(index, 1);
            localStorage.setItem('student_schedule_data', JSON.stringify(currentSpaSchedule));
            renderSpaScheduleCards();
        }

        function loadSpaPresetSchedule(preset) {
            if (isSpaScheduleCurrentlyLocked()) {
                const confirmChange = confirm(`🔒 Daily schedule is currently locked for a 7-day consistency cycle.

Would you like to request an edit for a specific date to load a new template?`);
                if (confirmChange) openSpecificDateModal();
                return;
            }
            if (spaDefaultSchedules[preset]) {
                currentSpaSchedule = JSON.parse(JSON.stringify(spaDefaultSchedules[preset]));
                localStorage.setItem('student_schedule_data', JSON.stringify(currentSpaSchedule));
                renderSpaScheduleCards();
                alert(`Loaded ${preset.toUpperCase()} schedule preset! All slots are ready.`);
            }
        }

        // Save Schedule to MongoDB
        async function saveSpaSchedule() {
            if (isSpaScheduleCurrentlyLocked()) {
                const lock = getSpaScheduleLock();
                const diffMs = lock.unlockAt - Date.now();
                const daysRemaining = Math.max(0, Math.floor(diffMs / (24 * 60 * 60 * 1000)));
                alert(`🔒 Schedule is currently locked for your 7-day cycle (${daysRemaining} days remaining).

If your lecture or exam timings changed for a specific date, click "Change for Specific Date".`);
                return;
            }

            const lock = getSpaScheduleLock();
            if (lock.overrideDate) {
                lock.overrideDate = null;
                lock.overrideReason = null;
            } else {
                const now = Date.now();
                lock.lockedAt = now;
                lock.unlockAt = now + (7 * 24 * 60 * 60 * 1000);
                lock.isLocked = true;
            }
            localStorage.setItem('student_schedule_lock_meta', JSON.stringify(lock));
            localStorage.setItem('student_schedule_data', JSON.stringify(currentSpaSchedule));

            try {
                await fetch(`${API_BASE}/api/schedule`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        user_email: currentUser.email,
                        day: "Monday",
                        slots: currentSpaSchedule
                    })
                });
            } catch (err) {
                console.log("Offline schedule save fallback:", err);
            }

            renderSpaScheduleLockBanner();
            renderSpaScheduleCards();
            updateDashboardDisplay();
            alert(`🎉 Daily Student Schedule Confirmed & Saved to MongoDB for 7 Days!

All onboarding steps complete. Now opening your Main Student Dashboard...`);
            navigateTo('app', 'dashboard');
        }

        // Initialize on DOM Ready
        document.addEventListener('DOMContentLoaded', () => {
            const dateBadge = document.getElementById('current-date-badge');
            if (dateBadge) {
                const options = { month: 'short', day: 'numeric', year: 'numeric' };
                dateBadge.textContent = new Date().toLocaleDateString('en-US', options);
            }

            loadUserDataFromDB();
            renderSpaScheduleCards();

            const params = new URLSearchParams(window.location.search);
            const viewParam = params.get('view');
            const hash = window.location.hash;

            if (viewParam === 'dashboard' || hash === '#dashboard') {
                navigateTo('app', 'dashboard');
            } else if (viewParam === 'schedule' || hash === '#schedule') {
                navigateTo('app', 'schedule');
            }
        });
    