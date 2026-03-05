import { MenuItem } from "../Model/menuItemModel.js";

describe("MenuItem Model Tests", () => {
  test("should have correct table name", () => {
    expect(MenuItem.tableName).toBe("menu_items");
  });

  test("should have required fields", () => {
    const attributes = MenuItem.rawAttributes;
    expect(attributes).toHaveProperty("name");
    expect(attributes).toHaveProperty("description");
    expect(attributes).toHaveProperty("price");
    expect(attributes).toHaveProperty("category");
    expect(attributes).toHaveProperty("imageUrl");
    expect(attributes).toHaveProperty("isAvailable");
    expect(attributes).toHaveProperty("isSpecial");
    expect(attributes).toHaveProperty("prepTimeMinutes");
  });

  test("should have correct default values", () => {
    const attributes = MenuItem.rawAttributes;
    expect(attributes.isAvailable.defaultValue).toBe(true);
    expect(attributes.isSpecial.defaultValue).toBe(false);
    expect(attributes.prepTimeMinutes.defaultValue).toBe(5);
  });
});
