import { jest } from '@jest/globals';
import { createAdminIfNotExists } from "../Model/adminModel.js";

describe("Admin Model Tests", () => {
  test("should export createAdminIfNotExists function", () => {
    expect(typeof createAdminIfNotExists).toBe("function");
  });

  test("should be callable", async () => {
    await expect(createAdminIfNotExists()).resolves.not.toThrow();
  });
});
