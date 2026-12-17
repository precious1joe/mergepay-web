import { describe, it, expect } from "vitest";
import { expenseFormSchema, createExpenseFormSchema } from "./expense";

describe("expenseFormSchema validation", () => {
  it("accepts valid expense payload", () => {
    const validPayload = {
      title: "Team Dinner",
      description: "Pizza and drinks",
      amount: "50.00",
      assetCode: "XLM",
      assetIssuer: null,
      splitType: "equal" as const,
      shares: [
        { userId: "user-alice", amount: undefined, percent: undefined },
        { userId: "user-bob", amount: undefined, percent: undefined },
      ],
      payerUserId: "user-alice",
      memo: "MP:ABC12",
    };
    const result = expenseFormSchema.safeParse(validPayload);
    expect(result.success).toBe(true);
  });

  it("rejects missing title", () => {
    const payload = {
      title: "",
      amount: "50.00",
      assetCode: "XLM",
      splitType: "equal" as const,
      shares: [{ userId: "user-alice" }],
    };
    const result = expenseFormSchema.safeParse(payload);
    expect(result.success).toBe(false);
  });

  it("rejects negative or zero amounts", () => {
    const payload = {
      title: "Dinner",
      amount: "0",
      assetCode: "XLM",
      splitType: "equal" as const,
      shares: [{ userId: "user-alice" }],
    };
    const result = expenseFormSchema.safeParse(payload);
    expect(result.success).toBe(false);
  });

  it("rejects empty participant selections", () => {
    const payload = {
      title: "Dinner",
      amount: "50.00",
      assetCode: "XLM",
      splitType: "equal" as const,
      shares: [],
    };
    const result = expenseFormSchema.safeParse(payload);
    expect(result.success).toBe(false);
  });
});
