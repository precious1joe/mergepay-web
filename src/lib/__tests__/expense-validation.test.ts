import { describe, it, expect } from "vitest";
import { createExpenseSchema } from "../validations/expense";
import assert from "node:assert/strict";
import { SETTLEMENT_ASSETS } from "../constants";

describe("createExpenseSchema", () => {
  const validExpense = {
    title: "Dinner",
    amount: 50.25,
    currency: { code: "XLM" },
    paidBy: "user_1",
    splitType: "equal" as const,
    splits: [
      { userId: "user_1", amount: 25.125 },
      { userId: "user_2", amount: 25.125 },
    ],
  };

  it("validates a correct expense input", () => {
    const result = createExpenseSchema.safeParse(validExpense);
    expect(result.success).toBe(true);
  });

  it("fails on zero or negative amounts", () => {
    const zeroResult = createExpenseSchema.safeParse({ ...validExpense, amount: 0 });
    expect(zeroResult.success).toBe(false);

    const negativeResult = createExpenseSchema.safeParse({ ...validExpense, amount: -10 });
    expect(negativeResult.success).toBe(false);
  });

  it("fails when decimal precision exceeds 7 decimal places", () => {
    const precisionResult = createExpenseSchema.safeParse({
      ...validExpense,
      amount: 10.12345678,
    });
    expect(precisionResult.success).toBe(false);

    const validPrecision = createExpenseSchema.safeParse({
      ...validExpense,
      amount: 10.1234567,
    });
    expect(validPrecision.success).toBe(true);
  });

  it("fails on invalid splits or negative split amounts", () => {
    const invalidSplit = createExpenseSchema.safeParse({
      ...validExpense,
      splits: [{ userId: "user_1", amount: -5 }],
    });
    expect(invalidSplit.success).toBe(false);
  });
});


const memberIds = ["user-a", "user-b"];

const validExpense = {
  title: "Dinner",
  amount: "12.5",
  assetCode: "XLM",
  assetIssuer: null,
  splitType: "equal",
  shares: [{ userId: "user-a" }, { userId: "user-b" }],
  payerUserId: "user-a",
};

const groupExpenseSchema = createExpenseFormSchema({
  memberIds,
  supportedAssets: SETTLEMENT_ASSETS,
});

const createExpenseFormSchemaTest = createExpenseFormSchema({
  memberIds,
  supportedAssets: SETTLEMENT_ASSETS,
});

function parse(overrides: Record<string, unknown> = {}) {
  return groupExpenseSchema.safeParse({ ...validExpense, ...overrides });
}

function issueAt(result: ReturnType<typeof parse>, path: string) {
  assert.equal(result.success, false);
  if (result.success) return undefined;
  return result.error.issues.find((issue: { path: (string | number)[] }) => issue.path.join(".") === path);
}