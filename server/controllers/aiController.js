import Client from "../models/Client.js";
import Project from "../models/Project.js";
import Invoice from "../models/Invoice.js";
import AiInsight from "../models/AiInsight.js";
import asyncHandler from "../utils/asyncHandler.js";
import { askGeminiJSON } from "../config/gemini.js";

export const getBusinessAdvice = asyncHandler(async (req, res) => {
  const { topic = "general", question = "" } = req.body;
  const orgId = req.user.organization;

  const [totalClients, totalProjects, revenueAgg] = await Promise.all([
    Client.countDocuments({ organization: orgId }),
    Project.countDocuments({ organization: orgId }),
    Invoice.aggregate([
      { $match: { organization: orgId, status: "Paid" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
  ]);

  const prompt = `You are a business consultant AI inside a business management SaaS.
Business context: ${totalClients} clients, ${totalProjects} projects, total revenue collected: $${revenueAgg[0]?.total || 0}.
Topic requested: ${topic}.
${question ? `Specific question: ${question}` : ""}
Return JSON with this shape:
{ "summary": string, "recommendations": [string, string, string, string], "priority": "Low"|"Medium"|"High" }`;

  const output = await askGeminiJSON(prompt);

  await AiInsight.create({
    organization: orgId,
    requestedBy: req.user._id,
    type: "business-advice",
    input: { topic, question },
    output,
  });

  res.status(200).json({ success: true, advice: output });
});

export const getBusinessHealthScore = asyncHandler(async (req, res) => {
  const orgId = req.user.organization;

  const [totalClients, totalProjects, projectsByStatus, invoiceStats] = await Promise.all([
    Client.countDocuments({ organization: orgId }),
    Project.countDocuments({ organization: orgId }),
    Project.aggregate([{ $match: { organization: orgId } }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
    Invoice.aggregate([
      { $match: { organization: orgId } },
      { $group: { _id: "$status", total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
  ]);

  const prompt = `You are a business health analysis AI. Given this data:
Total clients: ${totalClients}
Total projects: ${totalProjects}
Projects by status: ${JSON.stringify(projectsByStatus)}
Invoices by status: ${JSON.stringify(invoiceStats)}

Analyze and return JSON with this shape:
{ "score": number (0-100), "strengths": [string, string], "weaknesses": [string, string], "growthSuggestions": [string, string, string] }`;

  const output = await askGeminiJSON(prompt);

  await AiInsight.create({ organization: orgId, requestedBy: req.user._id, type: "health-score", output });

  res.status(200).json({ success: true, healthScore: output });
});

export const getClientRiskAnalysis = asyncHandler(async (req, res) => {
  const client = await Client.findOne({ _id: req.params.clientId, organization: req.user.organization });
  if (!client) return res.status(404).json({ success: false, message: "Client not found" });

  const [projects, invoices] = await Promise.all([
    Project.find({ client: client._id }),
    Invoice.find({ client: client._id }),
  ]);

  const overdueInvoices = invoices.filter((i) => i.status === "Overdue").length;
  const delayedProjects = projects.filter(
    (p) => p.status !== "Completed" && p.deadline && new Date(p.deadline) < new Date()
  ).length;

  const prompt = `You are a client risk analysis AI. Client: ${client.name}, status: ${client.status}.
Total projects: ${projects.length}, delayed/overdue projects: ${delayedProjects}.
Total invoices: ${invoices.length}, overdue invoices: ${overdueInvoices}.

Return JSON with this shape:
{ "trustScore": number (0-100), "latePaymentRisk": "Low"|"Medium"|"High", "projectDelayRisk": "Low"|"Medium"|"High", "recommendations": [string, string, string] }`;

  const output = await askGeminiJSON(prompt);

  await AiInsight.create({
    organization: req.user.organization,
    requestedBy: req.user._id,
    type: "client-risk",
    relatedClient: client._id,
    output,
  });

  res.status(200).json({ success: true, riskAnalysis: output });
});

export const getAiHistory = asyncHandler(async (req, res) => {
  const insights = await AiInsight.find({ organization: req.user.organization }).sort({ createdAt: -1 }).limit(30);
  res.status(200).json({ success: true, insights });
});
