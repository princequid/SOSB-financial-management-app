const express = require("express");
const { PrismaClient } = require("@prisma/client");
const auth = require("../middleware/auth");

const router = express.Router();
const prisma = new PrismaClient();

// ── GET /api/expenses ─────────────────────────────────
router.get("/", auth, async (req, res) => {
  try {
    const { from, to, page = 1, limit = 8 } = req.query;
    const where = {};

    if (from || to) {
      where.recordedAt = {};
      if (from) where.recordedAt.gte = new Date(from);
      if (to) where.recordedAt.lte = new Date(to);
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [records, total] = await Promise.all([
      prisma.expense.findMany({
        where,
        include: {
          expenseType: true,
          user: { select: { name: true } },
        },
        orderBy: { recordedAt: "desc" },
        skip,
        take: Number(limit),
      }),
      prisma.expense.count({ where }),
    ]);

    res.json({
      records,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
    });
  } catch (err) {
    console.error("Get expenses error:", err);
    res.status(500).json({ error: "Failed to fetch expense records" });
  }
});

// ── GET /api/expenses/types ───────────────────────────
router.get("/types", auth, async (req, res) => {
  try {
    const types = await prisma.expenseType.findMany({
      orderBy: { name: "asc" },
    });
    res.json(types);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch expense types" });
  }
});

// ── POST /api/expenses ────────────────────────────────
router.post("/", auth, async (req, res) => {
  try {
    const { expenseTypeId, description, amount, recordedAt } = req.body;

    if (!expenseTypeId || !amount || !recordedAt) {
      return res
        .status(400)
        .json({ error: "Expense type, amount and date are required" });
    }

    if (parseFloat(amount) <= 0) {
      return res
        .status(400)
        .json({ error: "Amount must be greater than zero" });
    }

    const record = await prisma.expense.create({
      data: {
        userId: req.user.userId,
        expenseTypeId: Number(expenseTypeId),
        description: description || "",
        amount: parseFloat(amount),
        recordedAt: new Date(recordedAt),
      },
      include: { expenseType: true },
    });

    res.status(201).json(record);
  } catch (err) {
    console.error("Create expense error:", err);
    res.status(500).json({ error: "Failed to save expense record" });
  }
});

// ── DELETE /api/expenses/:id ──────────────────────────
router.delete("/:id", auth, async (req, res) => {
  try {
    if (req.user.role !== "ADMIN") {
      return res.status(403).json({ error: "Only admins can delete records" });
    }

    const id = Number(req.params.id);
    const existing = await prisma.expense.findUnique({ where: { id } });

    if (!existing) {
      return res.status(404).json({ error: "Record not found" });
    }

    await prisma.expense.delete({ where: { id } });
    res.json({ message: "Expense record deleted successfully" });
  } catch (err) {
    console.error("Delete expense error:", err);
    res.status(500).json({ error: "Failed to delete expense record" });
  }
});

module.exports = router;
