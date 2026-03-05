import { User } from "../Model/userModel.js";

describe("User Model Tests", () => {
  test("should have correct table name", () => {
    expect(User.tableName).toBe("users");
  });

  test("should have required fields", () => {
    const attributes = User.rawAttributes;
    expect(attributes).toHaveProperty("firstName");
    expect(attributes).toHaveProperty("lastName");
    expect(attributes).toHaveProperty("email");
    expect(attributes).toHaveProperty("password");
    expect(attributes).toHaveProperty("phone");
    expect(attributes).toHaveProperty("address");
    expect(attributes).toHaveProperty("role");
  });

  test("should have correct default role", () => {
    const attributes = User.rawAttributes;
    expect(attributes.role.defaultValue).toBe("CUSTOMER");
  });

  test("email should be unique", () => {
    const attributes = User.rawAttributes;
    expect(attributes.email.unique).toBe(true);
  });
});
