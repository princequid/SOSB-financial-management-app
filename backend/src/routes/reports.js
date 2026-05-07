const express = require("express");
const { PrismaClient } = require("@prisma/client");
const auth = require("../middleware/auth");

const router = express.Router();
const prisma = new PrismaClient();

// ── GET /api/reports/summary ──────────────────────────
router.get("/summary", auth, async (req, res) => {
  try {
    const [
      totalIncome,
      totalExpenses,
      incomeCount,
      expenseCount,
      recentIncome,
      recentExpenses,
    ] = await Promise.all([
      prisma.income.aggregate({ _sum: { amount: true } }),
      prisma.expense.aggregate({ _sum: { amount: true } }),
      prisma.income.count(),
      prisma.expense.count(),
      prisma.income.findMany({
        take: 5,
        orderBy: { recordedAt: "desc" },
        include: { incomeType: true },
      }),
      prisma.expense.findMany({
        take: 5,
        orderBy: { recordedAt: "desc" },
        include: { expenseType: true },
      }),
    ]);

    const incTotal = Number(totalIncome._sum.amount) || 0;
    const expTotal = Number(totalExpenses._sum.amount) || 0;

    res.json({
      totalIncome: incTotal,
      totalExpenses: expTotal,
      netBalance: incTotal - expTotal,
      incomeCount,
      expenseCount,
      recentTransactions: [
        ...recentIncome.map((r) => ({ ...r, category: "Income" })),
        ...recentExpenses.map((r) => ({ ...r, category: "Expense" })),
      ]
        .sort((a, b) => new Date(b.recordedAt) - new Date(a.recordedAt))
        .slice(0, 5),
    });
  } catch (err) {
    console.error("Summary error:", err);
    res.status(500).json({ error: "Failed to fetch summary" });
  }
});

// ── GET /api/reports/trial-balance ────────────────────
router.get("/trial-balance", auth, async (req, res) => {
  try {
    const { from, to } = req.query;

    const dateFilter = {
      recordedAt: {
        gte: new Date(from || "2000-01-01"),
        lte: new Date(to || new Date()),
      },
    };

    const [incomeTypes, expenseTypes, incomeGroups, expenseGroups] =
      await Promise.all([
        prisma.incomeType.findMany({ orderBy: { name: "asc" } }),
        prisma.expenseType.findMany({ orderBy: { name: "asc" } }),
        prisma.income.groupBy({
          by: ["incomeTypeId"],
          where: dateFilter,
          _sum: { amount: true },
        }),
        prisma.expense.groupBy({
          by: ["expenseTypeId"],
          where: dateFilter,
          _sum: { amount: true },
        }),
      ]);

    const income = incomeTypes.map((t) => ({
      id: t.id,
      type: t.name,
      amount: Number(
        incomeGroups.find((g) => g.incomeTypeId === t.id)?._sum.amount || 0,
      ),
    }));

    const expenses = expenseTypes.map((t) => ({
      id: t.id,
      type: t.name,
      amount: Number(
        expenseGroups.find((g) => g.expenseTypeId === t.id)?._sum.amount || 0,
      ),
    }));

    const totalIncome = income.reduce((s, r) => s + r.amount, 0);
    const totalExpense = expenses.reduce((s, r) => s + r.amount, 0);
    const netBalance = totalIncome - totalExpense;

    res.json({
      income,
      expenses,
      totalIncome,
      totalExpense,
      netBalance,
      period: { from: from || "All time", to: to || "Today" },
    });
  } catch (err) {
    console.error("Trial balance error:", err);
    res.status(500).json({ error: "Failed to generate trial balance" });
  }
});

module.exports = router;
