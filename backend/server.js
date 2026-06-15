import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenerativeAI } from "@google/generative-ai";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// In-memory OTP storage (email -> { otp, expiresAt })
const OTP_STORE = new Map();

// Helper function to send email OTP
async function sendOTPEmail(email, otp) {
  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT || 587;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || `"Prompt Lab Auth" <noreply@promptlab.com>`;

  // Fallback to mock mode if credentials are not specified
  if (!host || !user || !pass) {
    console.log("\n============================================");
    console.log(`[MOCK EMAIL] OTP for ${email} is: ${otp}`);
    console.log("============================================\n");
    return { isMock: true };
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port == 465,
    auth: { user, pass }
  });

  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #1E294B; background-color: #0A0E1A; color: #E2E8F0; border-radius: 8px;">
      <h2 style="color: #3B82F6; text-align: center;">Prompt Capability Lab</h2>
      <p>Hello,</p>
      <p>Your one-time verification code is below. It is valid for 5 minutes:</p>
      <div style="text-align: center; margin: 30px 0;">
        <span style="font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #10B981; background: #121A2E; padding: 10px 20px; border: 1px solid #1E294B; border-radius: 4px;">${otp}</span>
      </div>
      <p>If you did not request this code, you can safely ignore this email.</p>
      <hr style="border: 0; border-top: 1px solid #1E294B; margin: 20px 0;">
      <p style="font-size: 12px; color: #64748B; text-align: center;">This is an automated message, please do not reply.</p>
    </div>
  `;

  await transporter.sendMail({
    from,
    to: email,
    subject: `Verification Code: ${otp}`,
    html: htmlContent
  });

  return { isMock: false };
}

// Authentication validation middleware
const requireAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Authentication required. Please log in." });
  }

  const token = authHeader.split(" ")[1];
  const jwtSecret = process.env.JWT_SECRET || "super_secret_prompt_lab_key_123!";

  try {
    const decoded = jwt.verify(token, jwtSecret);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token. Please log in again." });
  }
};

// Route to request a 6-digit login OTP
app.post("/api/auth/send-otp", async (req, res) => {
  const { email } = req.body;
  if (!email || !email.includes("@")) {
    return res.status(400).json({ error: "Please provide a valid email address." });
  }

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes expiry

  OTP_STORE.set(email.toLowerCase(), { otp, expiresAt });

  try {
    const result = await sendOTPEmail(email, otp);
    res.json({ 
      success: true, 
      message: result.isMock ? "OTP generated in Mock Mode (check server console)." : "OTP sent to your email.",
      isMock: result.isMock 
    });
  } catch (err) {
    console.error("Failed to send OTP:", err);
    res.status(500).json({ error: "Failed to send email. Please check your SMTP settings or try again." });
  }
});

// Route to verify the OTP and return JWT session token
app.post("/api/auth/verify-otp", async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) {
    return res.status(400).json({ error: "Email and verification code are required." });
  }

  const entry = OTP_STORE.get(email.toLowerCase());
  if (!entry) {
    return res.status(400).json({ error: "No verification code requested for this email." });
  }

  if (Date.now() > entry.expiresAt) {
    OTP_STORE.delete(email.toLowerCase());
    return res.status(400).json({ error: "Verification code has expired. Please request a new one." });
  }

  if (entry.otp !== otp.trim()) {
    return res.status(400).json({ error: "Invalid verification code. Please try again." });
  }

  // OTP verified, clear it from memory and issue JWT
  OTP_STORE.delete(email.toLowerCase());

  const jwtSecret = process.env.JWT_SECRET || "super_secret_prompt_lab_key_123!";
  const token = jwt.sign({ email: email.toLowerCase() }, jwtSecret, { expiresIn: "7d" });

  res.json({ success: true, token, email: email.toLowerCase() });
});

const SCENARIOS = {
  "travel": {
    name: "Smart Travel Planner",
    description: "Patna to Mumbai Itinerary, Budget vs Luxury mode",
    problem: "Designing an optimized 4-day travel itinerary from Patna to Mumbai that balances mode of transport, sightseeing, food options, and accommodation based on either a tight budget (under ₹15,000) or high-end luxury preferences (unlimited budget, 5-star experiences).",
    data: "Flight/train availability, typical hotel prices, top tourist attractions (Gateway of India, Marine Drive, Elephanta Caves), local cuisines/restaurants, travel seasons.",
    objectives: "Generate a detailed hour-by-hour itinerary that details transport modes, recommended stays, budget breakdown, and local dining, switching dynamically between Budget and Luxury modes."
  },
  "finance": {
    name: "Smart Financial & Tax Advisor",
    description: "Income/Expense tracking, Tax-saving schemes",
    problem: "A salaried individual earning ₹18 LPA needs to optimize tax planning under the Old vs New Tax Regime in India while managing an expense tracker.",
    data: "Income details, monthly expenses (rent, groceries, SIPs, insurance), Section 80C limits, 80D details, standard deductions, HRA guidelines.",
    objectives: "Formulate a customized tax saving plan, estimate tax liabilities under both regimes, recommend investment allocation (PPF, ELSS, NPS), and flag high expenditure categories."
  },
  "event": {
    name: "Automated Event/Wedding Organizer",
    description: "Venue, Catering, Guest and Budget management",
    problem: "Planning a 2-day destination wedding/event for 200 guests with a strict budget of ₹25 Lakhs, coordinating venue booking, catering, decorations, and guest hospitality.",
    data: "Venue options (lawn, banquet hall, resort), catering rates per plate (veg vs non-veg), vendor costs, decoration themes, itinerary for events (Mehendi, Sangeet, Wedding reception).",
    objectives: "Create an end-to-end event execution plan, allocate the ₹25 Lakh budget across components with a 10% contingency buffer, and draft a guest seating/hospitality matrix."
  },
  "health": {
    name: "Personal Health & Fitness Coach",
    description: "Medical background, customized diet & workout routine",
    problem: "Developing a 12-week rehabilitation and fitness program for a 35-year-old corporate desk worker with mild hypertension and a desk-bound lifestyle, aiming for fat loss and cardiovascular health.",
    data: "Daily calorie requirements, macronutrient distributions, low-sodium food recommendations, beginner strength & cardio routines, desk ergonomics, medical precautions.",
    objectives: "Provide a structured daily meal plan, a progressive workout routine (home-friendly), weekly habit tracking, and safety guidelines tailored to hypertension."
  },
  "exam": {
    name: "College/Exam Preparation & Resource Finder",
    description: "Syllabus tracking, 30-day timetable, resource aggregator",
    problem: "A student needs to prepare for a highly competitive engineering entrance or semester exam in 30 days, covering 3 major subjects with varying weightages.",
    data: "Exam syllabus split, difficulty levels, lists of recommended textbooks/YouTube channels/reference sites, daily study limit (8 hours).",
    objectives: "Generate a daily study timetable prioritizing high-yield topics, allocate specific revision/mock test days, and aggregate suggested resources for difficult topics."
  }
};

// Clean Markdown JSON wrapping if present
function cleanJSONString(str) {
  let cleaned = str.trim();
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.slice(7);
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.slice(3);
  }
  if (cleaned.endsWith("```")) {
    cleaned = cleaned.slice(0, -3);
  }
  return cleaned.trim();
}

app.post("/api/evaluate", requireAuth, async (req, res) => {
  const { userPrompt, scenarioId } = req.body;

  if (!userPrompt || !scenarioId) {
    return res.status(400).json({ error: "Missing userPrompt or scenarioId in request body." });
  }

  const scenario = SCENARIOS[scenarioId];
  if (!scenario) {
    return res.status(404).json({ error: "Invalid scenarioId provided." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === "") {
    // Generate simulated evaluation results based on prompt analysis
    const wordCount = userPrompt.trim().split(/\s+/).filter(Boolean).length;
    const lowerPrompt = userPrompt.toLowerCase();

    // Check basic presence of RCTCO concepts
    const hasRole = lowerPrompt.includes("you are") || lowerPrompt.includes("act as") || lowerPrompt.includes("role") || lowerPrompt.includes("expert") || lowerPrompt.includes("persona");
    const hasContext = lowerPrompt.includes("budget") || lowerPrompt.includes("income") || lowerPrompt.includes("guest") || lowerPrompt.includes("hypertension") || lowerPrompt.includes("syllabus") || lowerPrompt.includes("student") || lowerPrompt.includes("traveler");
    const hasTask = wordCount > 12;
    const hasConstraints = lowerPrompt.includes("limit") || lowerPrompt.includes("avoid") || lowerPrompt.includes("do not") || lowerPrompt.includes("restrict") || lowerPrompt.includes("budget") || lowerPrompt.includes("under");
    const hasOutput = lowerPrompt.includes("table") || lowerPrompt.includes("json") || lowerPrompt.includes("format") || lowerPrompt.includes("list") || lowerPrompt.includes("markdown");

    const roleScore = hasRole ? Math.floor(Math.random() * 4) + 16 : Math.floor(Math.random() * 4) + 6;
    const contextScore = hasContext ? Math.floor(Math.random() * 4) + 16 : Math.floor(Math.random() * 4) + 6;
    const taskScore = hasTask ? Math.floor(Math.random() * 4) + 16 : Math.floor(Math.random() * 4) + 6;
    const constraintsScore = hasConstraints ? Math.floor(Math.random() * 4) + 16 : Math.floor(Math.random() * 4) + 6;
    const outputScore = hasOutput ? Math.floor(Math.random() * 4) + 16 : Math.floor(Math.random() * 4) + 6;

    const totalScore = roleScore + contextScore + taskScore + constraintsScore + outputScore;

    const MOCK_EXPERT_PROMPTS = {
      "travel": {
        suggested: "Act as an expert Indian Travel Concierge. Design a comprehensive 4-day itinerary from Patna to Mumbai for a traveler on a strict budget (under ₹15,000 total). Provide details for budget trains (e.g., Suvidha or Express) and cheap flight options. Select 3 safe hostels or budget stays with pricing. Map out an hour-by-hour guide including visits to Marine Drive, Gateway of India, and Colaba Causeway. Include budget local dining tips. Output the plan in a clear table format (Day, Hour, Activity, Cost, Notes) with a summary paragraph comparing how this itinerary would scale if switched to an unlimited 'Luxury Mode'.",
        why: [
          "Sets a clear expert persona ('expert Indian Travel Concierge') which guides LLM tone.",
          "Defines deep contextual inputs (budget bounds under ₹15,000, specific source and destination).",
          "Explicitly formats output in a structured table and summary paragraph.",
          "Outlines clear constraints and variables to compare against (luxury mode comparison)."
        ]
      },
      "finance": {
        suggested: "You are a licensed Indian Chartered Accountant and personal finance advisor. I earn ₹18 LPA gross salaried. My monthly expenses are: rent (₹35,000), groceries (₹10,000), mutual fund SIPs (₹20,000), and health insurance. Please calculate my tax liability under the Old Tax Regime vs. the New Tax Regime. Maximize all applicable deductions under Section 80C (up to ₹1.5L) and Section 80D (up to ₹25k) and check my HRA exemption eligibility. Provide a structured comparison table showing Taxable Income, Deductions, Tax Owed, and Net Take-home for both regimes. Suggest a portfolio allocation to cover any remaining tax-saving limits. Explain the final recommendations clearly.",
        why: [
          "Establishes professional authority ('Chartered Accountant'), boosting mathematical detail accuracy.",
          "Supplies raw data parameters (₹18L gross salary, specific monthly line-item rents and savings).",
          "Demands structured comparison layouts (Taxable Income, deductions, take-home across regimes).",
          "Dictates precise calculation objectives (80C, 80D, and HRA check checks)."
        ]
      },
      "event": {
        suggested: "You are a professional luxury wedding planner. I am planning a 2-day destination wedding for 200 guests with a maximum budget of ₹25 Lakhs. Create a comprehensive budget allocation sheet dividing costs across Venue, Catering (assume ₹1500/plate for 4 meals), Decor/Sound, Vendors (Photo/DJ/Makeup), and a 10% contingency buffer. Provide an hourly execution timeline for the Mehendi, Sangeet, Wedding, and Reception. Lastly, draft a logistics checklist for managing guest check-ins, dietary preferences (veg vs non-veg), and seating allocations. Format the output in clean markdown sections with bullet points and comparison tables.",
        why: [
          "Assigns a target persona with industry-specific capabilities ('professional wedding planner').",
          "Injects rigid constraints (₹25L budget cap, 200 guests, 10% contingency reserve, plate costs).",
          "Establishes precise event components (Mehendi, Sangeet, Wedding, Reception).",
          "Directs multi-formatted output structures (timeline, spreadsheet-style allocation, checklist)."
        ]
      },
      "health": {
        suggested: "You are an elite Fitness Coach and Clinical Dietitian specializing in hypertension-friendly rehabilitation. Create a 12-week progressive fitness and nutrition program for a 35-year-old corporate worker (178cm, 88kg, sitting 9h/day) diagnosed with mild Stage 1 hypertension and lower back tightness. Provide: 1) A daily meal plan totaling 2,200 calories, high-protein, low-sodium (under 1500mg/day). 2) A 4-day beginner home workout routine utilizing resistance bands and 5kg dumbbells. Focus on core stability and mobility. 3) A list of dangerous exercises to avoid due to blood pressure spikes (e.g. heavy overhead presses, Valsalva maneuver). 4) A habit tracker template for hydration, sleep, and steps. Output in markdown with daily schedules.",
        why: [
          "Aligns specialized health-safety rules ('Clinical Dietitian specializing in hypertension').",
          "Includes highly specific health/biometric details (weight, desk hours, back pain, stage 1 HTN).",
          "Applies critical safety constraints (avoid heavy overhead presses, Valsalva maneuver).",
          "Assembles actionable multi-tier targets (diet, exercise, safety restrictions, habit templates)."
        ]
      },
      "exam": {
        suggested: "Act as an academic coach and resource curator specializing in engineering entrance preparation. I have exactly 30 days to study. The subjects are Physics (40% weightage, difficult), Chemistry (30% weightage, medium), and Mathematics (30% weightage, difficult) across 12 total chapters. Create a detailed 30-day study plan allocating 8 hours daily. Factor in spaced repetition (reviewing topics on day 3, 7, and 14) and assign the final 5 days exclusively for mock tests and error log reviews. For each subject, recommend specific free high-quality study resources (such as particular YouTube channels, open-source textbooks, and cheat sheets). Format the output as a 30-day checklist table.",
        why: [
          "Focuses the role on pedagogy ('academic coach and resource curator').",
          "Sets strict time boundaries (30 days total, 8 study hours daily limit).",
          "Builds evidence-based study parameters (spaced repetition milestones, mock tests).",
          "Demands curated digital tools and formats outcomes into a clean daily checkbox matrix."
        ]
      }
    };

    const mockData = MOCK_EXPERT_PROMPTS[scenarioId] || MOCK_EXPERT_PROMPTS["travel"];

    return res.json({
      isMock: true,
      total_score: totalScore,
      rctco_scores: { role: roleScore, context: contextScore, task: taskScore, constraints: constraintsScore, output: outputScore },
      readiness: {
        context_clear: hasContext,
        instruction_clear: hasTask,
        structured_output: hasOutput
      },
      strengths: [
        hasRole ? "Clearly defined the expected persona role." : null,
        hasContext ? "Supplied key parameters for scenario context." : null,
        hasOutput ? "Explicitly demanded a structured output format." : "Prompt contains clear intent."
      ].filter(Boolean),
      improvements: [
        !hasRole ? "Add an expert persona or role (e.g. 'Act as a professional advisor...')." : null,
        !hasConstraints ? "Define specific boundaries and negative rules." : null,
        !hasOutput ? "Specify layout/format details (e.g. 'output as a markdown table')." : null
      ].filter(Boolean),
      gap_analysis: [
        {
          element: "Role",
          gap: !hasRole ? "No explicit agent persona was configured." : "Role definition can be narrower.",
          impact: "The AI is forced to use standard fallback text instead of precise expert vocabulary.",
          fix: "Prefix the prompt: 'Act as an elite expert in this field.'"
        },
        {
          element: "Constraints",
          gap: !hasConstraints ? "Missing negative constraints or limits." : "Limits can include budget bounds.",
          impact: "The AI might propose answers exceeding budget caps or violating safety parameters.",
          fix: "Add boundary guidelines (e.g. 'restrict options to under target costs')."
        }
      ],
      suggested_prompt: mockData.suggested,
      why_better: mockData.why
    });
  }

  const geminiKey = process.env.GEMINI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;

  const systemPrompt = `
You are an expert Prompt Engineering Evaluator. Your goal is to evaluate the user's prompt engineering capability using the "RCTCO" framework:
- **Role**: Does the prompt define a clear persona/role for the LLM? (Score 0-20)
- **Context**: Does it provide sufficient background information, context, or input data? (Score 0-20)
- **Task**: Does it state the core task clearly? (Score 0-20)
- **Constraints**: Does it detail clear instructions, limitations, rules, and negative constraints? (Score 0-20)
- **Output**: Does it define the output structure, tone, style, or format? (Score 0-20)

Evaluate the User Prompt against the following Scenario details:
- **Scenario Name**: ${scenario.name}
- **Business Problem**: ${scenario.problem}
- **Available Data**: ${scenario.data}
- **Target Objectives**: ${scenario.objectives}

User Prompt to Evaluate:
"""
${userPrompt}
"""

Evaluation Guidelines:
1. Break down the scores for each of the 5 pillars (Role, Context, Task, Constraints, Output). Each score should be an integer from 0 to 20, representing how well the user prompt defines this aspect for the specific scenario.
2. The total_score must be the sum of these 5 breakout scores (0 to 100).
3. Under 'readiness', determine if:
   - context_clear is true (the user's prompt provides sufficient context for this scenario)
   - instruction_clear is true (the core instructions are actionable and non-ambiguous)
   - structured_output is true (the prompt explicitly requests a structured output like JSON, tables, lists, etc.)
4. List up to 3 strengths (what the prompt did well) and up to 3 improvements (concrete missing pieces).
5. Generate a Gap Analysis Matrix: A list of objects containing 'element' (e.g. "Role", "Context", "Task", "Constraints", or "Output"), 'gap' (what was missing), 'impact' (why it matters), and 'fix' (how to fix it). Provide at least 2-3 entries.
6. Provide a 'suggested_prompt' which represents a high-quality expert prompt model for this scenario that implements all RCTCO elements perfectly.
7. Provide 'why_better', a list of bullet points (strings) explaining why the suggested expert prompt yields superior results compared to typical prompts.

Your response MUST be strict, valid JSON matching the following schema. Do not wrap the JSON in markdown code blocks in your API response unless required, but to be safe, output ONLY raw JSON.

Schema:
{
  "total_score": number,
  "rctco_scores": {
    "role": number,
    "context": number,
    "task": number,
    "constraints": number,
    "output": number
  },
  "readiness": {
    "context_clear": boolean,
    "instruction_clear": boolean,
    "structured_output": boolean
  },
  "strengths": ["string"],
  "improvements": ["string"],
  "gap_analysis": [
    {
      "element": "string",
      "gap": "string",
      "impact": "string",
      "fix": "string"
    }
  ],
  "suggested_prompt": "string",
  "why_better": ["string"]
}
`;

  // --- OPTION 1: Groq API ---
  if (groqKey && groqKey.trim() !== "") {
    const GROQ_MODELS = [
      "llama-3.3-70b-specdec",
      "llama-3.1-70b-versatile",
      "llama3-70b-8192",
      "llama-3.1-8b-instant"
    ];

    let lastError = null;
    for (const modelName of GROQ_MODELS) {
      try {
        console.log(`[Groq Evaluator] Attempting model: ${modelName}`);
        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${groqKey.trim()}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: modelName,
            messages: [
              {
                role: "system",
                content: "You are an expert Prompt Engineering Assessor. Respond only with valid structured JSON matching the requested schema. Do not include any conversational intro or markdown formatting."
              },
              {
                role: "user",
                content: systemPrompt
              }
            ],
            response_format: { type: "json_object" },
            temperature: 0.1
          })
        });

        if (!response.ok) {
          const errText = await response.text();
          throw new Error(`Groq API returned ${response.status}: ${errText}`);
        }

        const data = await response.json();
        const responseText = data.choices[0].message.content;
        const cleanedText = cleanJSONString(responseText);
        const parsedJSON = JSON.parse(cleanedText);
        
        console.log(`[Groq Evaluator] Evaluation successful using model: ${modelName}`);
        return res.json({ ...parsedJSON, provider: "groq", model: modelName });
      } catch (err) {
        console.warn(`[Groq Evaluator] Model ${modelName} failed. Details:`, err.message);
        lastError = err;
      }
    }

    // If all models failed, fall through to mock or return error
    console.error("[Groq Evaluator] All models failed.", lastError);
    return res.status(522).json({
      error: "All configured Groq models failed to evaluate the prompt.",
      details: lastError.message
    });
  }

  // --- OPTION 2: Gemini API ---
  if (geminiKey && geminiKey.trim() !== "") {
    try {
      console.log(`[Gemini Evaluator] Contacting Gemini API`);
      const genAI = new GoogleGenerativeAI(geminiKey.trim());
      const model = genAI.getGenerativeModel({
        model: "gemini-1.5-flash",
        generationConfig: { responseMimeType: "application/json" }
      });

      const result = await model.generateContent(systemPrompt);
      const responseText = await result.response.text();
      const cleanedText = cleanJSONString(responseText);
      const parsedJSON = JSON.parse(cleanedText);

      console.log(`[Gemini Evaluator] Evaluation successful`);
      return res.json({ ...parsedJSON, provider: "gemini" });
    } catch (error) {
      console.error("Gemini API Error:", error);
      return res.status(500).json({
        error: "Failed to evaluate the prompt using Gemini API.",
        details: error.message
      });
    }
  }

  // --- OPTION 3: Fallback Mock Evaluator (if no keys configured) ---
  console.log(`[Mock Evaluator] No keys found. Generating mock response.`);
  // Generate simulated evaluation results based on prompt analysis
  const wordCount = userPrompt.trim().split(/\s+/).filter(Boolean).length;
  const lowerPrompt = userPrompt.toLowerCase();
  
  // Check basic presence of RCTCO concepts
  const hasRole = lowerPrompt.includes("you are") || lowerPrompt.includes("act as") || lowerPrompt.includes("role") || lowerPrompt.includes("expert") || lowerPrompt.includes("persona") || lowerPrompt.includes("advisor") || lowerPrompt.includes("planner") || lowerPrompt.includes("coach") || lowerPrompt.includes("consultant");
  const hasTask = wordCount > 12;
  const hasOutput = lowerPrompt.includes("table") || lowerPrompt.includes("json") || lowerPrompt.includes("format") || lowerPrompt.includes("list") || lowerPrompt.includes("markdown") || lowerPrompt.includes("csv") || lowerPrompt.includes("timeline") || lowerPrompt.includes("checklist");

  // Heuristics for Scenario-specific Context and Constraints
  let hasContext = false;
  let hasConstraints = false;

  if (scenarioId === "travel") {
    // Context: check for source/destination/duration keywords
    hasContext = lowerPrompt.includes("patna") || lowerPrompt.includes("mumbai") || lowerPrompt.includes("itinerary") || lowerPrompt.includes("trip") || lowerPrompt.includes("day") || lowerPrompt.includes("traveler");
    // Constraints: check for budget caps, transport variables, or modes
    hasConstraints = lowerPrompt.includes("15,000") || lowerPrompt.includes("15k") || lowerPrompt.includes("budget") || lowerPrompt.includes("under") || lowerPrompt.includes("limit") || lowerPrompt.includes("luxury") || lowerPrompt.includes("train") || lowerPrompt.includes("flight");
  } else if (scenarioId === "finance") {
    // Context: salaried income parameters, rents, or Mutual Funds
    hasContext = lowerPrompt.includes("18") || lowerPrompt.includes("lpa") || lowerPrompt.includes("rent") || lowerPrompt.includes("expense") || lowerPrompt.includes("sip") || lowerPrompt.includes("salaried") || lowerPrompt.includes("income");
    // Constraints: old/new regimes, tax slab limits, HRA exemptions, Section 80C/80D
    hasConstraints = lowerPrompt.includes("old") || lowerPrompt.includes("new") || lowerPrompt.includes("regime") || lowerPrompt.includes("80c") || lowerPrompt.includes("80d") || lowerPrompt.includes("hra") || lowerPrompt.includes("deduction") || lowerPrompt.includes("exemption");
  } else if (scenarioId === "event") {
    // Context: guests, resorts, venues, lawns
    hasContext = lowerPrompt.includes("wedding") || lowerPrompt.includes("event") || lowerPrompt.includes("200") || lowerPrompt.includes("guest") || lowerPrompt.includes("venue") || lowerPrompt.includes("resort") || lowerPrompt.includes("banquet");
    // Constraints: wedding budget limits, Plate rates, contingency allocations, sound rates
    hasConstraints = lowerPrompt.includes("25") || lowerPrompt.includes("lakh") || lowerPrompt.includes("contingency") || lowerPrompt.includes("budget") || lowerPrompt.includes("buffer") || lowerPrompt.includes("vendor") || lowerPrompt.includes("catering") || lowerPrompt.includes("plate");
  } else if (scenarioId === "health") {
    // Context: age, height, weight stats, hypertension diagnosis, back tightness
    hasContext = lowerPrompt.includes("35") || lowerPrompt.includes("hypertension") || lowerPrompt.includes("back") || lowerPrompt.includes("desk") || lowerPrompt.includes("weight") || lowerPrompt.includes("heart") || lowerPrompt.includes("sitting");
    // Constraints: sodium caps, progressive rules, cardio restrictions, bands/dumbbells
    hasConstraints = lowerPrompt.includes("sodium") || lowerPrompt.includes("salt") || lowerPrompt.includes("avoid") || lowerPrompt.includes("restrict") || lowerPrompt.includes("limit") || lowerPrompt.includes("safety") || lowerPrompt.includes("band") || lowerPrompt.includes("dumbbell");
  } else if (scenarioId === "exam") {
    // Context: study timelines, chapters count, physics/chemistry/math subjects
    hasContext = lowerPrompt.includes("study") || lowerPrompt.includes("30") || lowerPrompt.includes("physics") || lowerPrompt.includes("chemistry") || lowerPrompt.includes("math") || lowerPrompt.includes("chapter") || lowerPrompt.includes("syllabus");
    // Constraints: daily study limits (8 hours), active recall, spaced repetition, mock dates
    hasConstraints = lowerPrompt.includes("8") || lowerPrompt.includes("hour") || lowerPrompt.includes("repetition") || lowerPrompt.includes("spaced") || lowerPrompt.includes("recall") || lowerPrompt.includes("mock") || lowerPrompt.includes("revision");
  }

  const roleScore = hasRole ? Math.floor(Math.random() * 3) + 18 : Math.floor(Math.random() * 4) + 6;
  const contextScore = hasContext ? Math.floor(Math.random() * 3) + 18 : Math.floor(Math.random() * 4) + 6;
  const taskScore = hasTask ? Math.floor(Math.random() * 3) + 18 : Math.floor(Math.random() * 4) + 6;
  const constraintsScore = hasConstraints ? Math.floor(Math.random() * 3) + 18 : Math.floor(Math.random() * 4) + 6;
  const outputScore = hasOutput ? Math.floor(Math.random() * 3) + 18 : Math.floor(Math.random() * 4) + 6;

  const totalScore = roleScore + contextScore + taskScore + constraintsScore + outputScore;

  const MOCK_EXPERT_PROMPTS = {
    "travel": {
      suggested: "Act as an expert Indian Travel Concierge. Design a comprehensive 4-day itinerary from Patna to Mumbai for a traveler on a strict budget (under ₹15,000 total). Provide details for budget trains (e.g., Suvidha or Express) and cheap flight options. Select 3 safe hostels or budget stays with pricing. Map out an hour-by-hour guide including visits to Marine Drive, Gateway of India, and Colaba Causeway. Include budget local dining tips. Output the plan in a clear table format (Day, Hour, Activity, Cost, Notes) with a summary paragraph comparing how this itinerary would scale if switched to an unlimited 'Luxury Mode'.",
      why: [
        "Sets a clear expert persona ('expert Indian Travel Concierge') which guides LLM tone.",
        "Defines deep contextual inputs (budget bounds under ₹15,000, specific source and destination).",
        "Explicitly formats output in a structured table and summary paragraph.",
        "Outlines clear constraints and variables to compare against (luxury mode comparison)."
      ]
    },
    "finance": {
      suggested: "You are a licensed Indian Chartered Accountant and personal finance advisor. I earn ₹18 LPA gross salaried. My monthly expenses are: rent (₹35,000), groceries (₹10,000), mutual fund SIPs (₹20,000), and health insurance. Please calculate my tax liability under the Old Tax Regime vs. the New Tax Regime. Maximize all applicable deductions under Section 80C (up to ₹1.5L) and Section 80D (up to ₹25k) and check my HRA exemption eligibility. Provide a structured comparison table showing Taxable Income, Deductions, Tax Owed, and Net Take-home for both regimes. Suggest a portfolio allocation to cover any remaining tax-saving limits. Explain the final recommendations clearly.",
      why: [
        "Establishes professional authority ('Chartered Accountant'), boosting mathematical detail accuracy.",
        "Supplies raw data parameters (₹18L gross salary, specific monthly line-item rents and savings).",
        "Demands structured comparison layouts (Taxable Income, deductions, take-home across regimes).",
        "Dictates precise calculation objectives (80C, 80D, and HRA check checks)."
      ]
    },
    "event": {
      suggested: "You are a professional luxury wedding planner. I am planning a 2-day destination wedding for 200 guests with a maximum budget of ₹25 Lakhs. Create a comprehensive budget allocation sheet dividing costs across Venue, Catering (assume ₹1500/plate for 4 meals), Decor/Sound, Vendors (Photo/DJ/Makeup), and a 10% contingency buffer. Provide an hourly execution timeline for the Mehendi, Sangeet, Wedding, and Reception. Lastly, draft a logistics checklist for managing guest check-ins, dietary preferences (veg vs non-veg), and seating allocations. Format the output in clean markdown sections with bullet points and comparison tables.",
      why: [
        "Assigns a target persona with industry-specific capabilities ('professional wedding planner').",
        "Injects rigid constraints (₹25L budget cap, 200 guests, 10% contingency reserve, plate costs).",
        "Establishes precise event components (Mehendi, Sangeet, Wedding, Reception).",
        "Directs multi-formatted output structures (timeline, spreadsheet-style allocation, checklist)."
      ]
    },
    "health": {
      suggested: "You are an elite Fitness Coach and Clinical Dietitian specializing in hypertension-friendly rehabilitation. Create a 12-week progressive fitness and nutrition program for a 35-year-old corporate worker (178cm, 88kg, sitting 9h/day) diagnosed with mild Stage 1 hypertension and lower back tightness. Provide: 1) A daily meal plan totaling 2,200 calories, high-protein, low-sodium (under 1500mg/day). 2) A 4-day beginner home workout routine utilizing resistance bands and 5kg dumbbells. Focus on core stability and mobility. 3) A list of dangerous exercises to avoid due to blood pressure spikes (e.g. heavy overhead presses, Valsalva maneuver). 4) A habit tracker template for hydration, sleep, and steps. Output in markdown with daily schedules.",
      why: [
        "Aligns specialized health-safety rules ('Clinical Dietitian specializing in hypertension').",
        "Includes highly specific health/biometric details (weight, desk hours, back pain, stage 1 HTN).",
        "Applies critical safety constraints (avoid heavy overhead presses, Valsalva maneuver).",
        "Assembles actionable multi-tier targets (diet, exercise, safety restrictions, habit templates)."
      ]
    },
    "exam": {
      suggested: "Act as an academic coach and resource curator specializing in engineering entrance preparation. I have exactly 30 days to study. The subjects are Physics (40% weightage, difficult), Chemistry (30% weightage, medium), and Mathematics (30% weightage, difficult) across 12 total chapters. Create a detailed 30-day study plan allocating 8 hours daily. Factor in spaced repetition (reviewing topics on day 3, 7, and 14) and assign the final 5 days exclusively for mock tests and error log reviews. For each subject, recommend specific free high-quality study resources (such as particular YouTube channels, open-source textbooks, and cheat sheets). Format the output as a 30-day checklist table.",
      why: [
        "Focuses the role on pedagogy ('academic coach and resource curator').",
        "Sets strict time boundaries (30 days total, 8 study hours daily limit).",
        "Builds evidence-based study parameters (spaced repetition milestones, mock tests).",
        "Demands curated digital tools and formats outcomes into a clean daily checkbox matrix."
      ]
    }
  };

  const mockData = MOCK_EXPERT_PROMPTS[scenarioId] || MOCK_EXPERT_PROMPTS["travel"];

  return res.json({
    isMock: true,
    total_score: totalScore,
    rctco_scores: { role: roleScore, context: contextScore, task: taskScore, constraints: constraintsScore, output: outputScore },
    readiness: {
      context_clear: hasContext,
      instruction_clear: hasTask,
      structured_output: hasOutput
    },
    strengths: [
      hasRole ? "Clearly defined the expected persona role." : null,
      hasContext ? "Supplied key parameters for scenario context." : null,
      hasOutput ? "Explicitly demanded a structured output format." : "Prompt contains clear intent."
    ].filter(Boolean),
    improvements: [
      !hasRole ? "Add an expert persona or role (e.g. 'Act as a professional advisor...')." : null,
      !hasConstraints ? "Define specific boundaries and negative rules." : null,
      !hasOutput ? "Specify layout/format details (e.g. 'output as a markdown table')." : null
    ].filter(Boolean),
    gap_analysis: [
      {
        element: "Role",
        gap: !hasRole ? "No explicit agent persona was configured." : "Role definition can be narrower.",
        impact: "The AI is forced to use standard fallback text instead of precise expert vocabulary.",
        fix: "Prefix the prompt: 'Act as an elite expert in this field.'"
      },
      {
        element: "Constraints",
        gap: !hasConstraints ? "Missing negative constraints or limits." : "Limits can include budget bounds.",
        impact: "The AI might propose answers exceeding budget caps or violating safety parameters.",
        fix: "Add boundary guidelines (e.g. 'restrict options to under target costs')."
      }
    ],
    suggested_prompt: mockData.suggested,
    why_better: mockData.why
  });
});

// Endpoint to fetch scenarios directly
app.get("/api/scenarios", requireAuth, (req, res) => {
  res.json(SCENARIOS);
});

app.listen(PORT, () => {
  console.log(`Backend server is running on http://localhost:${PORT}`);
});
