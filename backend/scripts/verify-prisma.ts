import "dotenv/config";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const userCount = await prisma.user.count();
  const incomeCount = await prisma.income.count();
  const expenseCount = await prisma.expense.count();
  console.log(`✅ Connected. users=${userCount}  incomes=${incomeCount}  expenses=${expenseCount}`);
}

main()
  .catch((e) => { console.error("❌ Connection failed:", e.message); process.exit(1); })
  .finally(() => prisma.$disconnect());
