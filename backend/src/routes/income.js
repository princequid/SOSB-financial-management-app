const express = require("express");
const { PrismaClient } = require("@prisma/client");
const auth = require("../middleware/auth");

const router = express.Router();
const prisma = new PrismaClient();

// ── GET /api/income ───────────────────────────────────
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
      prisma.income.findMany({
        where,
        include: {
          incomeType: true,
          user: { select: { name: true } },
        },
        orderBy: { recordedAt: "desc" },
        skip,
        take: Number(limit),
      }),
      prisma.income.count({ where }),
    ]);

    res.json({
      records,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
    });
  } catch (err) {
    console.error("Get income error:", err);
    res.status(500).json({ error: "Failed to fetch income records" });
  }
});

// ── GET /api/income/types ─────────────────────────────
router.get("/types", auth, async (req, res) => {
  try {
    const types = await prisma.incomeType.findMany({
      orderBy: { name: "asc" },
    });
    res.json(types);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch income types" });
  }
});

// ── POST /api/income ──────────────────────────────────
router.post("/", auth, async (req, res) => {
  try {
    const { incomeTypeId, description, amount, recordedAt } = req.body;

    if (!incomeTypeId || !amount || !recordedAt) {
      return res
        .status(400)
        .json({ error: "Income type, amount and date are required" });
    }

    if (parseFloat(amount) <= 0) {
      return res
        .status(400)
        .json({ error: "Amount must be greater than zero" });
    }

    const record = await prisma.income.create({
      data: {
        userId: req.user.userId,
        incomeTypeId: Number(incomeTypeId),
        description: description || "",
        amount: parseFloat(amount),
        recordedAt: new Date(recordedAt),
      },
      include: { incomeType: true },
    });

    res.status(201).json(record);
  } catch (err) {
    console.error("Create income error:", err);
    res.status(500).json({ error: "Failed to save income record" });
  }
});

// ── DELETE /api/income/:id ────────────────────────────
router.delete("/:id", auth, async (req, res) => {
  try {
    if (req.user.role !== "ADMIN") {
      return res.status(403).json({ error: "Only admins can delete records" });
    }

    const id = Number(req.params.id);
    const existing = await prisma.income.findUnique({ where: { id } });

    if (!existing) {
      return res.status(404).json({ error: "Record not found" });
    }

    await prisma.income.delete({ where: { id } });
    res.json({ message: "Income record deleted successfully" });
  } catch (err) {
    console.error("Delete income error:", err);
    res.status(500).json({ error: "Failed to delete income record" });
  }
});

module.exports = router;
