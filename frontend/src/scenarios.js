export const SCENARIOS = [
  {
    id: "travel",
    name: "Smart Travel Planner",
    tagline: "Patna to Mumbai Itinerary (Budget vs Luxury)",
    problem: "Designing an optimized 4-day travel itinerary from Patna to Mumbai that balances mode of transport, sightseeing, food options, and accommodation based on either a tight budget (under ₹15,000) or high-end luxury preferences (unlimited budget, 5-star experiences).",
    data: [
      "Flight and train timetables, pricing trends, and booking cycles.",
      "Typical hotel rates: budget hostels/dorms vs. premium 5-star boutique hotels.",
      "Top tourist locations: Gateway of India, Marine Drive, Elephanta Caves, Juhu Beach.",
      "Dining directories: authentic Mumbai street food spots vs. Michelin-style fine dining.",
      "Local transit options: Mumbai Local trains, auto-rickshaws, app cabs, and metro routes."
    ],
    objectives: [
      "Generate a detailed hour-by-hour 4-day travel schedule.",
      "Provide clear transport mode recommendations with travel durations.",
      "List recommended stays and local dining recommendations aligned to the selected mode.",
      "Explicitly outline a dynamic toggle mode to shift the itinerary between budget and luxury options."
    ],
    samplePrompts: {
      poor: "Make a plan for a trip from Patna to Mumbai. I want a 4 day plan. Keep it cheap.",
      good: "Act as an expert Indian Travel Concierge. Design a comprehensive 4-day itinerary from Patna to Mumbai for a traveler on a strict budget (under ₹15,000 total). Provide details for budget trains (e.g., Suvidha or Express) and cheap flight options. Select 3 safe hostels or budget stays with pricing. Map out an hour-by-hour guide including visits to Marine Drive, Gateway of India, and Colaba Causeway. Include budget local dining tips. Output the plan in a clear table format (Day, Hour, Activity, Cost, Notes) with a summary paragraph comparing how this itinerary would scale if switched to an unlimited 'Luxury Mode'."
    }
  },
  {
    id: "finance",
    name: "Smart Financial & Tax Advisor",
    tagline: "Income/Expense Tracking & Tax Optimization",
    problem: "A salaried individual earning ₹18 LPA needs to optimize tax planning under the Old vs. New Tax Regimes in India while managing expenses and investments.",
    data: [
      "Gross income details (₹18 Lakhs per annum) and monthly take-home salary.",
      "Monthly expenditures: rent (₹35k), groceries (₹10k), mutual fund SIPs (₹20k), health insurance.",
      "Tax deduction limits: Section 80C (PPF, ELSS, EPF up to ₹1.5 Lakhs), Section 80D (Health insurance).",
      "Standard deductions (₹50,000) and HRA exemption rules under Old Regime.",
      "Tax slabs for both Old Tax Regime and New Tax Regime."
    ],
    objectives: [
      "Compare estimated tax liabilities under both the Old and New tax regimes.",
      "Formulate a customized investment recommendation list to maximize tax savings under 80C and 80D.",
      "Flag monthly high-expenditure categories based on the cash flow profile.",
      "Deliver a final recommendation on which regime to opt for with step-by-step instructions."
    ],
    samplePrompts: {
      poor: "Help me save tax. I earn 18 LPA. My rent is 35k. Give me some tips.",
      good: "You are a licensed Indian Chartered Accountant and personal finance advisor. I earn ₹18 LPA gross salaried. My monthly expenses are: rent (₹35,000), groceries (₹10,000), mutual fund SIPs (₹20,000), and health insurance. Please calculate my tax liability under the Old Tax Regime vs. the New Tax Regime. Maximize all applicable deductions under Section 80C (up to ₹1.5L) and Section 80D (up to ₹25k) and check my HRA exemption eligibility. Provide a structured comparison table showing Taxable Income, Deductions, Tax Owed, and Net Take-home for both regimes. Suggest a portfolio allocation to cover any remaining tax-saving limits. Explain the final recommendations clearly."
    }
  },
  {
    id: "event",
    name: "Automated Event & Wedding Organizer",
    tagline: "Destination Wedding Budget & Vendor Management",
    problem: "Planning a 2-day destination wedding/event for 200 guests with a strict budget of ₹25 Lakhs, coordinating venue booking, catering, decorations, and guest hospitality.",
    data: [
      "Venue options: heritage resort, seaside lawn, banquet hall (rental rates + capacity).",
      "Catering rates: veg plate price vs. non-veg plate price per guest.",
      "Vendor expenses: photographer, DJ, decorator, makeup artist, sound system.",
      "Event schedule: Mehendi, Sangeet (Day 1), Wedding ceremony, Reception (Day 2).",
      "Contingency buffers: recommended standard margins for wedding events."
    ],
    objectives: [
      "Create a complete timeline for the 2-day events with vendor tasks.",
      "Construct a granular budget allocation model showing costs per category.",
      "Integrate a 10% contingency buffer to handle variable vendor rates.",
      "Provide a guest logistics check-list including seating plan models and food preference tracking."
    ],
    samplePrompts: {
      poor: "Help me plan a wedding for 200 guests with 25 lakhs budget. Give me venue ideas.",
      good: "You are a professional luxury wedding planner. I am planning a 2-day destination wedding for 200 guests with a maximum budget of ₹25 Lakhs. Create a comprehensive budget allocation sheet dividing costs across Venue, Catering (assume ₹1500/plate for 4 meals), Decor/Sound, Vendors (Photo/DJ/Makeup), and a 10% contingency buffer. Provide an hourly execution timeline for the Mehendi, Sangeet, Wedding, and Reception. Lastly, draft a logistics checklist for managing guest check-ins, dietary preferences (veg vs non-veg), and seating allocations. Format the output in clean markdown sections with bullet points and comparison tables."
    }
  },
  {
    id: "health",
    name: "Personal Health & Fitness Coach",
    tagline: "Rehabilitation, Diet, and Workout Routine",
    problem: "Developing a 12-week progressive rehabilitation and fitness program for a 35-year-old corporate desk worker with mild hypertension and a sedentary lifestyle.",
    data: [
      "Physical stats: 35 years old, height 178 cm, weight 88 kg, desk job (9 hours sitting).",
      "Medical background: mild hypertension (stage 1, managed), tight lower back, weak core.",
      "Dietary details: consumes fast food often, daily water intake 1.5L, target intake 2,200 kcal.",
      "Available equipment: home setup, set of resistance bands, 5kg dumbbells, yoga mat.",
      "Workout capacity: beginner, prefers 30-40 minute sessions, 4 days a week."
    ],
    objectives: [
      "Provide a structured 7-day initial meal plan targeting 2,200 calories with low-sodium guidelines.",
      "Formulate a progressive workout routine emphasizing core activation, mobility, and steady-state cardio.",
      "Establish strict safety guidelines and exercises to avoid for hypertension.",
      "Integrate weekly habit tracking questions to monitor sleep, hydration, and stress levels."
    ],
    samplePrompts: {
      poor: "Create a diet and workout plan for a 35 year old guy who is 88kg and has high BP.",
      good: "You are an elite Fitness Coach and Clinical Dietitian specializing in hypertension-friendly rehabilitation. Create a 12-week progressive fitness and nutrition program for a 35-year-old corporate worker (178cm, 88kg, sitting 9h/day) diagnosed with mild Stage 1 hypertension and lower back tightness. Provide: 1) A daily meal plan totaling 2,200 calories, high-protein, low-sodium (under 1500mg/day). 2) A 4-day beginner home workout routine utilizing resistance bands and 5kg dumbbells. Focus on core stability and mobility. 3) A list of dangerous exercises to avoid due to blood pressure spikes (e.g. heavy overhead presses, Valsalva maneuver). 4) A habit tracker template for hydration, sleep, and steps. Output in markdown with daily schedules."
    }
  },
  {
    id: "exam",
    name: "College/Exam Prep & Resource Finder",
    tagline: "30-Day Syllabus Tracker & Resource Finder",
    problem: "A student needs to prepare for a highly competitive engineering entrance or semester exam in 30 days, covering 3 major subjects with varying weightages.",
    data: [
      "Subjects: Physics (40% weightage, hard), Chemistry (30% weightage, medium), Mathematics (30% weightage, hard).",
      "Syllabus: 12 key chapters total (Physics 5, Chemistry 3, Maths 4).",
      "Study availability: 8 hours per day max (break times excluded).",
      "Target: revision of theory, solving 10 years of past year papers, and mock exams.",
      "Resources: textbooks, free online video sites, cheat sheets, and active forums."
    ],
    objectives: [
      "Generate a 30-day chronological study timetable prioritizing high-weightage topics.",
      "Allocate specific days for mock exams, review sessions, and error analysis.",
      "Aggregate a list of top free resources (YouTube playlists, interactive tools, formula cheat sheets).",
      "Incorporate active recall and spaced repetition milestones in the plan."
    ],
    samplePrompts: {
      poor: "Make a 30 day timetable for physics chemistry and maths. I need to study 8 hours a day.",
      good: "Act as an academic coach and resource curator specializing in engineering entrance preparation. I have exactly 30 days to study. The subjects are Physics (40% weightage, difficult), Chemistry (30% weightage, medium), and Mathematics (30% weightage, difficult) across 12 total chapters. Create a detailed 30-day study plan allocating 8 hours daily. Factor in spaced repetition (reviewing topics on day 3, 7, and 14) and assign the final 5 days exclusively for mock tests and error log reviews. For each subject, recommend specific free high-quality study resources (such as particular YouTube channels, open-source textbooks, and cheat sheets). Format the output as a 30-day checklist table."
    }
  }
];
