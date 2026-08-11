import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import multer from 'multer';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const app = express();
const PORT = 3000;

// Multer memory storage setup to hold file buffers
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024, // max 15MB file size
  }
});

// JSON parsing middleware
app.use(express.json({ limit: '10mb' }));

// Lazy initializer for the Gemini Client
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error(
        'GEMINI_API_KEY is not defined. Please set it in your environment or Settings > Secrets panel.'
      );
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// Structured JSON Schema for Expense Data extraction
const expenseSchema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: "The name of the merchant, vendor, or billing company. Try to be concise yet descriptive (e.g., 'Starbucks', 'Walmart', 'Pacific Gas & Electric').",
    },
    amount: {
      type: Type.NUMBER,
      description: "The total final amount of the expense, bill, or receipt. Must be a positive decimal number.",
    },
    date: {
      type: Type.STRING,
      description: "The date of the purchase/transaction in YYYY-MM-DD format. If the exact date is missing, use the current year (2026) and current month.",
    },
    category: {
      type: Type.STRING,
      description: "The best fitting category. Must be exactly one of: 'Food & Dining', 'Transportation', 'Utilities & Bills', 'Shopping & Retail', 'Entertainment', 'Healthcare & Medical', 'Other'.",
    },
    type: {
      type: Type.STRING,
      description: "Must be either 'receipt' (for typical cash register receipts) or 'bill' (for utility bills, monthly invoices, subscriptions).",
    },
    notes: {
      type: Type.STRING,
      description: "A short, helpful summary of what was bought or what the bill covers. If there is any itemized list, summarize it briefly here.",
    },
    tags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Extracted or inferred tags formatted with leading # (e.g. ['#food', '#business', '#tax-deductible']).",
    },
    lineItems: {
      type: Type.ARRAY,
      description: "An array of individual line items, if visible. Extract name and amount for each item.",
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING, description: "Description or name of the item" },
          amount: { type: Type.NUMBER, description: "Individual cost of the item" },
          quantity: { type: Type.INTEGER, description: "Quantity of the item purchased (default to 1 if not clear)" }
        },
        required: ["name", "amount"]
      }
    }
  },
  required: ["title", "amount", "date", "category", "type"]
};

// Structured JSON Schema for Monthly Spending Narrative Summary
const monthlySummarySchema = {
  type: Type.OBJECT,
  properties: {
    narrativeSummary: {
      type: Type.STRING,
      description: "A compelling, 2-3 sentence executive textual analysis of the current month's spending patterns, velocity, and key themes.",
    },
    spendingVelocity: {
      type: Type.STRING,
      description: "Assessment of spending speed (e.g. 'Controlled & Steady', 'Spike in Week 2', 'High Discretionary Velocity').",
    },
    weeklyBreakdown: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          weekLabel: { type: Type.STRING, description: "e.g. 'Week 1 (Aug 1 - 7)'" },
          totalSpent: { type: Type.NUMBER, description: "Total spent in this week" },
          keyInsight: { type: Type.STRING, description: "1 sentence observation for this week" }
        },
        required: ["weekLabel", "totalSpent", "keyInsight"]
      }
    },
    largestPurchase: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        amount: { type: Type.NUMBER },
        category: { type: Type.STRING }
      },
      required: ["title", "amount"]
    },
    topMerchants: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "List of top 3 most frequented merchants or vendors"
    },
    monthlyActionableAdvice: {
      type: Type.STRING,
      description: "1 single high-impact recommendation for the remainder of this month"
    }
  },
  required: ["narrativeSummary", "spendingVelocity", "weeklyBreakdown", "monthlyActionableAdvice"]
};

// Structured JSON Schema for Spending Insights
const insightsSchema = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.STRING,
      description: "A clear, encouraging 2-3 sentence executive summary of the user's spending habits and financial standing."
    },
    spendingHabits: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "3 distinct observations or patterns detected in their spending (e.g. 'High frequency of coffee/food dining purchases on weekdays', 'Consistent recurring utility bills')."
    },
    moneySavingTips: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "3-4 actionable, concrete, tailored money-saving advice tips directly relevant to their highest cost areas."
    },
    topSpendingCategory: {
      type: Type.STRING,
      description: "The name of the category with the highest total outlay."
    },
    financialHealthScore: {
      type: Type.INTEGER,
      description: "A score from 0 to 100 assessing spending control, budget compliance, and balance."
    }
  },
  required: ["summary", "spendingHabits", "moneySavingTips", "topSpendingCategory", "financialHealthScore"]
};

// 1. Health check endpoint
app.get('/api/health', (req: Request, res: Response) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    region: process.env.CLOUD_REGION || 'europe-west1',
    datacenter: 'Belgium (europe-west1)'
  });
});

// 2. Receipt and Bill scanning endpoint (takes image upload)
app.post('/api/scan-receipt', upload.single('receipt'), async (req: Request, res: Response): Promise<any> => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file uploaded.' });
    }

    const client = getGeminiClient();
    const base64Data = req.file.buffer.toString('base64');
    const mimeType = req.file.mimetype;

    const imagePart = {
      inlineData: {
        data: base64Data,
        mimeType: mimeType
      }
    };

    const textPart = {
      text: `Analyze this image of a receipt or bill. Extract the merchant name (title), total amount, transaction date, category, type (receipt or bill), line items, and any additional context. Return the extracted data in strict compliance with the requested JSON schema.`
    };

    const response = await client.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: { parts: [imagePart, textPart] },
      config: {
        responseMimeType: 'application/json',
        responseSchema: expenseSchema,
        systemInstruction: "You are an expert financial assistant specialized in OCR and scanning receipts/bills. Read images thoroughly and output precise JSON objects."
      }
    });

    const resultText = response.text?.trim() || '{}';
    const parsedData = JSON.parse(resultText);

    // Return the response along with a base64 string to render thumbnail on the frontend
    res.json({
      success: true,
      expense: parsedData,
      thumbnail: `data:${mimeType};base64,${base64Data}`
    });

  } catch (error: any) {
    console.error('Scan Receipt error:', error);
    res.status(500).json({
      error: error.message || 'Failed to scan receipt/bill.'
    });
  }
});

// 3. Voice processing endpoint (takes audio upload)
app.post('/api/voice-expense', upload.single('audio'), async (req: Request, res: Response): Promise<any> => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No audio file uploaded.' });
    }

    const client = getGeminiClient();
    const base64Data = req.file.buffer.toString('base64');
    const mimeType = req.file.mimetype;

    const audioPart = {
      inlineData: {
        data: base64Data,
        mimeType: mimeType
      }
    };

    // Provide context of current date
    const today = new Date().toISOString().split('T')[0];
    const textPart = {
      text: `Listen carefully to this spoken voice note about an expense. Extract the title (merchant or description), amount, date, category, type (receipt, bill, etc.), and helpful notes. If they say 'yesterday', 'today', or a weekday, calculate the correct date relative to today's date: ${today}. Return the structured expense details in strict compliance with the schema.`
    };

    const response = await client.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: { parts: [audioPart, textPart] },
      config: {
        responseMimeType: 'application/json',
        responseSchema: expenseSchema,
        systemInstruction: `You are an expert speech-to-text financial parser. Listen to spoken audio about expenses (such as "I spent twenty dollars at Walmart on groceries today" or "PG&E bill is forty five dollars due on Monday") and transform it into a highly structured expense JSON object.`
      }
    });

    const resultText = response.text?.trim() || '{}';
    const parsedData = JSON.parse(resultText);

    res.json({
      success: true,
      expense: parsedData
    });

  } catch (error: any) {
    console.error('Voice Expense error:', error);
    res.status(500).json({
      error: error.message || 'Failed to process voice expense.'
    });
  }
});

// 4. Natural language text command parser
app.post('/api/parse-text-command', async (req: Request, res: Response): Promise<any> => {
  try {
    const { command } = req.body;
    if (!command || typeof command !== 'string') {
      return res.status(400).json({ error: 'Command text is required.' });
    }

    const client = getGeminiClient();
    const today = new Date().toISOString().split('T')[0];

    const prompt = `Parse this natural language command describing an expense: "${command}".
    Today's reference date is: ${today}.
    
    Instructions:
    1. Extract merchant/title (e.g., 'Coffee', 'Starbucks', 'Uber', 'Electric Bill').
    2. Extract numeric amount (e.g., $50 -> 50, 'fifty dollars' -> 50).
    3. Calculate transaction date accurately relative to today (${today}):
       - 'yesterday' -> subtract 1 day from ${today}.
       - 'today' -> ${today}.
       - '2 days ago' -> subtract 2 days.
       - 'last Friday', 'on Monday', etc. -> calculate exact date in YYYY-MM-DD format.
    4. Determine the best category matching one of: 'Food & Dining', 'Transportation', 'Utilities & Bills', 'Shopping & Retail', 'Entertainment', 'Healthcare & Medical', 'Other'. Map words like 'Food', 'dining', 'coffee', 'groceries' to 'Food & Dining'.
    5. Determine type: 'receipt' for general expenses/purchases, or 'bill' for utility bills or monthly invoices.
    6. Extract tags if mentioned or implied (e.g. #food, #business, #work).
    
    Return the structured output conforming strictly to the requested JSON schema.`;

    const response = await client.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: expenseSchema,
        systemInstruction: "You are a smart financial command parser. You parse sentences like 'Spent $12.50 at Subway for lunch' or 'Gas bill $80 due on the 25th' into strict JSON models."
      }
    });

    const resultText = response.text?.trim() || '{}';
    const parsedData = JSON.parse(resultText);

    res.json({
      success: true,
      expense: parsedData
    });

  } catch (error: any) {
    console.error('Text Command Parser error:', error);
    res.status(500).json({
      error: error.message || 'Failed to parse text command.'
    });
  }
});

// 5. Spending Insights endpoint (analyzes expense records with Gemini)
app.post('/api/spending-insights', async (req: Request, res: Response): Promise<any> => {
  try {
    const { expenses, categoryBudgets } = req.body;
    if (!Array.isArray(expenses) || expenses.length === 0) {
      return res.status(400).json({ error: 'At least one expense record is required to generate insights.' });
    }

    const client = getGeminiClient();

    // Prepare a clean summary of expenses for Gemini to process
    const totalSpent = expenses.reduce((sum: number, item: any) => sum + (Number(item.amount) || 0), 0);
    const categoryTotals: Record<string, number> = {};
    expenses.forEach((item: any) => {
      const cat = item.category || 'Other';
      categoryTotals[cat] = (categoryTotals[cat] || 0) + (Number(item.amount) || 0);
    });

    const recentItems = expenses.slice(0, 25).map((e: any) => ({
      title: e.title,
      amount: e.amount,
      category: e.category,
      date: e.date,
      type: e.type,
      notes: e.notes
    }));

    const prompt = `Analyze this user's monthly spending data:
Total Spent: $${totalSpent.toFixed(2)}
Category Breakdown: ${JSON.stringify(categoryTotals)}
Defined Category Budgets: ${JSON.stringify(categoryBudgets || {})}
Recent Transactions (up to 25): ${JSON.stringify(recentItems)}

Provide a thoughtful financial analysis:
1. Executive summary of spending habits
2. 3 key observations on spending patterns
3. 3-4 realistic, practical money-saving tips customized to their actual top categories and recent transactions
4. Identify their top spending category
5. Calculate a financial health score (0-100) considering budget compliance and spending balance.

Return output strictly conforming to the requested JSON schema.`;

    const response = await client.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: insightsSchema,
        systemInstruction: "You are an expert personal finance advisor and budget coach. You provide helpful, empowering, non-judgmental spending insights and tailored money-saving tips based on user transaction data."
      }
    });

    const resultText = response.text?.trim() || '{}';
    const parsedData = JSON.parse(resultText);

    res.json({
      success: true,
      insights: parsedData
    });

  } catch (error: any) {
    console.error('Spending Insights error:', error);
    res.status(500).json({
      error: error.message || 'Failed to generate spending insights.'
    });
  }
});

// 6. Monthly Spending Summary Endpoint (Gemini Textual Analysis)
app.post('/api/monthly-summary', async (req: Request, res: Response): Promise<any> => {
  try {
    const { expenses, monthName, year } = req.body;
    if (!Array.isArray(expenses) || expenses.length === 0) {
      return res.status(400).json({ error: 'No transaction data provided for the selected month.' });
    }

    const client = getGeminiClient();

    const totalAmount = expenses.reduce((s: number, e: any) => s + (Number(e.amount) || 0), 0);
    const categoryTotals: Record<string, number> = {};
    expenses.forEach((item: any) => {
      const cat = item.category || 'Other';
      categoryTotals[cat] = (categoryTotals[cat] || 0) + (Number(item.amount) || 0);
    });

    const itemsSummary = expenses.slice(0, 30).map((e: any) => ({
      title: e.title,
      amount: e.amount,
      category: e.category,
      date: e.date
    }));

    const prompt = `Perform an executive textual analysis for the month of ${monthName || 'Current Month'} ${year || '2026'}.
Transactions count: ${expenses.length}
Total Month Spending: $${totalAmount.toFixed(2)}
Category Breakdown: ${JSON.stringify(categoryTotals)}
Recent Expenses: ${JSON.stringify(itemsSummary)}

Instructions:
1. Provide a narrative executive summary analyzing spending velocity, patterns, and financial behavior.
2. Provide a 3 to 4 week breakdown detailing weekly spending totals and key observations.
3. Identify the single largest purchase and top 3 frequented merchants.
4. Give 1 high-impact actionable recommendation for the user.

Return JSON conforming strictly to the requested schema.`;

    const response = await client.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: monthlySummarySchema,
        systemInstruction: "You are a senior financial analyst writing a personalized monthly spending summary report for a user's expense dashboard."
      }
    });

    const resultText = response.text?.trim() || '{}';
    const parsedData = JSON.parse(resultText);

    res.json({
      success: true,
      summary: parsedData
    });

  } catch (error: any) {
    console.error('Monthly Summary error:', error);
    res.status(500).json({
      error: error.message || 'Failed to generate monthly textual spending analysis.'
    });
  }
});

// 7. Real-Time Currency Exchange Rates Endpoint
app.get('/api/currency-rates', async (req: Request, res: Response): Promise<any> => {
  try {
    // Attempt fetching live FX rates from public API
    const response = await fetch('https://open.er-api.com/v6/latest/USD');
    if (response.ok) {
      const data = await response.json();
      if (data.result === 'success' && data.rates) {
        return res.json({
          success: true,
          source: 'Open Exchange Rates (Live)',
          base: 'USD',
          updatedAt: new Date().toISOString(),
          rates: {
            USD: 1.0,
            EUR: data.rates.EUR || 0.92,
            GBP: data.rates.GBP || 0.79,
            JPY: data.rates.JPY || 155.4,
            CAD: data.rates.CAD || 1.37,
            AUD: data.rates.AUD || 1.50,
            INR: data.rates.INR || 83.5,
            CHF: data.rates.CHF || 0.88,
            SGD: data.rates.SGD || 1.35
          }
        });
      }
    }

    // Fallback if public FX API fails or is unreachable
    res.json({
      success: true,
      source: 'Fallback FX System',
      base: 'USD',
      updatedAt: new Date().toISOString(),
      rates: {
        USD: 1.0,
        EUR: 0.92,
        GBP: 0.79,
        JPY: 155.40,
        CAD: 1.37,
        AUD: 1.50,
        INR: 83.50,
        CHF: 0.88,
        SGD: 1.35
      }
    });
  } catch (error: any) {
    console.error('Currency Rates error:', error);
    res.status(500).json({
      error: 'Failed to fetch real-time exchange rates.'
    });
  }
});

// Vite middleware integration
async function startViteServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log('Vite development middleware integrated.');
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log('Production static server configured.');
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Expense Tracker server running on port ${PORT}`);
  });
}

startViteServer().catch((err) => {
  console.error('Vite startup failed:', err);
});
