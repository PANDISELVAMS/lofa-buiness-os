import AiInsight from "../models/AiInsight.js";
import asyncHandler from "../utils/asyncHandler.js";
import { askGeminiJSON } from "../config/gemini.js";

// @desc    Personal work-advice AI for employees - time management, skill growth,
//          unique work ideas, or any open work-related doubt. Separate from the
//          admin/manager Business AI Assistant (different audience, different prompt).
// @route   POST /api/portal/my-ai/advice   body: { topic, question }
export const getMyWorkAdvice = asyncHandler(async (req, res) => {
  const { topic = "general", question = "" } = req.body;

  const topicPrompts = {
    "time-management": "Give practical, actionable time-management techniques suited for a working employee.",
    skills: "Suggest relevant skills to develop and how to start learning them, tailored to a general office/technical employee.",
    "work-ideas": "Suggest unique, practical ideas the employee could bring to their team or project to stand out.",
    general: "Answer the employee's general work-related question with practical, encouraging advice.",
  };

  const prompt = `You are a supportive career-growth AI assistant for an employee inside a company's internal tool.
Role: ${req.employee?.role || "Employee"}, Department: ${req.employee?.department || "General"}.
Topic: ${topic}. ${topicPrompts[topic] || topicPrompts.general}
${question ? `Employee's specific question: ${question}` : ""}

Return JSON with this shape:
{ "summary": string, "tips": [string, string, string, string], "encouragement": string }`;

  const output = await askGeminiJSON(prompt);

  await AiInsight.create({
    organization: req.user.organization,
    requestedBy: req.user._id,
    type: "business-advice",
    input: { topic, question, forEmployee: true },
    output,
  });

  res.status(200).json({ success: true, advice: output });
});
