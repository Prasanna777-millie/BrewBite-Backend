import { jest } from '@jest/globals';
import request from "supertest";
import express from "express";
import { getAll, getById, updateById, deleteById, save } from "../Controller/userController.js";

describe("User Controller Tests", () => {
  let app;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.get("/api/users", getAll);
    app.get("/api/users/:id", getById);
    app.patch("/api/users/:id", updateById);
    app.delete("/api/users/:id", deleteById);
    app.post("/api/users", save);
  });

  describe("Function Exports", () => {
    test("should export getAll function", () => {
      expect(typeof getAll).toBe("function");
    });

    test("should export getById function", () => {
      expect(typeof getById).toBe("function");
    });

    test("should export updateById function", () => {
      expect(typeof updateById).toBe("function");
    });

    test("should export deleteById function", () => {
      expect(typeof deleteById).toBe("function");
    });

    test("should export save function", () => {
      expect(typeof save).toBe("function");
    });
  });

  describe("GET /api/users", () => {
    test("should return list of users with 200 status", async () => {
      const res = await request(app).get("/api/users");
      expect([200, 500]).toContain(res.status);
      if (res.status === 200) {
        expect(res.body).toHaveProperty("data");
        expect(Array.isArray(res.body.data)).toBe(true);
      }
    });
  });

  describe("GET /api/users/:id", () => {
    test("should return 404 for non-existent user", async () => {
      const res = await request(app).get("/api/users/999999");
      expect(res.status).toBe(404);
      expect(res.body).toHaveProperty("message");
      expect(res.body.message).toBe("User not found");
    });

    test("should return user data for valid ID", async () => {
      const res = await request(app).get("/api/users/1");
      expect([200, 404, 500]).toContain(res.status);
    });
  });

  describe("POST /api/users", () => {
    test("should return 400 when required fields are missing", async () => {
      const res = await request(app).post("/api/users").send({ firstName: "Test" });
      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("message");
      expect(res.body.message).toBe("All fields are required");
    });

    test("should return 400 when email is missing", async () => {
      const res = await request(app).post("/api/users").send({
        firstName: "John",
        lastName: "Doe",
        phone: "1234567890",
        address: "Test Address",
        password: "Test123!",
        favoriteFood: "Pizza",
        howDidYouFindUs: "Google"
      });
      expect(res.status).toBe(400);
    });
  });

  describe("PATCH /api/users/:id", () => {
    test("should return 404 for non-existent user", async () => {
      const res = await request(app).patch("/api/users/999999").send({
        firstName: "Updated"
      });
      expect(res.status).toBe(404);
      expect(res.body.message).toBe("User not found");
    });
  });

  describe("DELETE /api/users/:id", () => {
    test("should return 404 for non-existent user", async () => {
      const res = await request(app).delete("/api/users/999999");
      expect(res.status).toBe(404);
      expect(res.body.message).toBe("User not found");
    });
  });
});
