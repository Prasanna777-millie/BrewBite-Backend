import userRouter from "../Routes/userRoutes.js";

describe("User Routes Tests", () => {
  test("should export user router", () => {
    expect(userRouter).toBeDefined();
  });
});
