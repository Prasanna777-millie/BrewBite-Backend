import adminDashboardRouter from "../Routes/adminDashboardRoutes.js";

describe("Admin Dashboard Routes Tests", () => {
  test("should export admin dashboard router", () => {
    expect(adminDashboardRouter).toBeDefined();
  });
});
