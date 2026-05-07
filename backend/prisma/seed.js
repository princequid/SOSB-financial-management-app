const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const INCOME_TYPES = [
  "Donation",
  "Transport",
  "Mercy Box",
  "Financial Support",
  "Utilities",
  "Development Levy",
  "Funeral",
  "Easter Retreat Support",
  "Xmas Party Contributions",
  "Easter Retreat Levy",
  "Girdle",
  "Hymn Book",
  "Gown",
  "Children Retreat Support",
  "Transport to Ho",
  "Cheques",
  "Others",
];

const EXPENSE_TYPES = [
  "Fuel",
  "Capital",
  "Printing & Stationery",
  "Computer Accessories",
  "ECG & Water",
  "Repairs & Maintenance",
  "Fuel & Lubricant",
  "Allowances",
  "Visitation",
  "Caretakers Salary",
  "Cleaning, fumegation & Sanitation",
  "Refuse Collection",
  "Dispossable Printing Cups",
  "Miscellaneous",
  "Caretaker Residence",
  "Xmas Party",
  "Annual Retreat fees",
  "Cheque to Bank",
  "Cash to Bank",
  "Funeral Donations",
  "Painting Works",
  "Girdle",
  "Publication",
  "Hymn Book",
  "Gown",
  "Children Retreat Support",
  "Transport To Ho/Akropong",
  "Postage Charges & Telephone",
];

async function main() {
  console.log("Seeding income types...");
  for (const name of INCOME_TYPES) {
    await prisma.incomeType.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    console.log("  ✔ " + name);
  }

  console.log("Seeding expense types...");
  for (const name of EXPENSE_TYPES) {
    await prisma.expenseType.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    console.log("  ✔ " + name);
  }

  console.log("\nSeed complete! Database is ready.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
