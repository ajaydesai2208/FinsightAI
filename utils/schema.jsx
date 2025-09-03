import {
  integer,
  numeric,
  pgTable,
  serial,
  varchar,
  timestamp,
  boolean,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const Budgets = pgTable(
  "budgets",
  {
    id: serial("id").primaryKey(),
    name: varchar("name").notNull(),
    amount: varchar("amount").notNull(),
    icon: varchar("icon"),
    createdBy: varchar("createdBy").notNull(),
  },
  (table) => ({
    idxCreatedBy: index("idx_budgets_createdBy").on(table.createdBy),
  })
);

export const Incomes = pgTable(
  "incomes",
  {
    id: serial("id").primaryKey(),
    name: varchar("name").notNull(),
    amount: varchar("amount").notNull(),
    icon: varchar("icon"),
    createdBy: varchar("createdBy").notNull(),
  },
  (table) => ({
    idxCreatedBy: index("idx_incomes_createdBy").on(table.createdBy),
  })
);
export const Expenses = pgTable(
  "expenses",
  {
    id: serial("id").primaryKey(),
    name: varchar("name").notNull(),
    amount: numeric("amount").notNull().default(0),
    budgetId: integer("budgetId").references(() => Budgets.id),
    createdAt: varchar("createdAt").notNull(),
    sourceTxnId: varchar("sourceTxnId"),
  },
  (table) => ({
    idxBudgetId: index("idx_expenses_budgetId").on(table.budgetId),
  })
);

// Plaid-linked data
export const PlaidItems = pgTable("plaid_items", {
  id: serial("id").primaryKey(),
  userId: varchar("userId").notNull(),
  itemId: varchar("itemId").notNull(),
  institutionName: varchar("institutionName"),
  accessTokenEncrypted: varchar("accessTokenEncrypted").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const BankAccounts = pgTable("bank_accounts", {
  id: serial("id").primaryKey(),
  userId: varchar("userId").notNull(),
  itemId: varchar("itemId").notNull(),
  accountId: varchar("accountId").notNull(),
  name: varchar("name"),
  mask: varchar("mask"),
  type: varchar("type"),
  subtype: varchar("subtype"),
});

export const BankTransactions = pgTable(
  "bank_transactions",
  {
    id: serial("id").primaryKey(),
    userId: varchar("userId").notNull(),
    accountId: varchar("accountId").notNull(),
    transactionId: varchar("transactionId").notNull(),
    name: varchar("name"),
    category: varchar("category"),
    date: timestamp("date").notNull(),
    amount: numeric("amount").notNull(),
    pending: boolean("pending").default(false).notNull(),
    source: varchar("source").default("plaid").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    ignored: boolean("ignored").default(false).notNull(),
  },
  (table) => ({
    uqUserTxn: uniqueIndex("uq_bank_txn_user_txnid").on(table.userId, table.transactionId),
    idxUserDate: index("idx_bank_txn_user_date").on(table.userId, table.date),
    idxUserAccount: index("idx_bank_txn_user_account").on(table.userId, table.accountId),
  })
);

export const ImportRules = pgTable("import_rules", {
  id: serial("id").primaryKey(),
  userId: varchar("userId").notNull(),
  matchType: varchar("matchType").notNull(), // 'category' | 'merchant'
  matchValue: varchar("matchValue").notNull(),
  budgetId: integer("budgetId").references(() => Budgets.id),
});

export const Recurring = pgTable("recurring", {
  id: serial("id").primaryKey(),
  userId: varchar("userId").notNull(),
  merchant: varchar("merchant").notNull(),
  amountAvg: numeric("amountAvg").notNull(),
  period: varchar("period").notNull(), // 'monthly' | 'weekly'
  count: integer("count").notNull(),
  nextDate: timestamp("nextDate"),
  lastSeen: timestamp("lastSeen").notNull(),
  confirmed: boolean("confirmed").default(false).notNull(),
  ignored: boolean("ignored").default(false).notNull(),
});
