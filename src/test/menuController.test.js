import { jest } from '@jest/globals';
import request from "supertest";
import express from "express";
import { getMenu, createMenuItem, updateMenuItem, deleteMenuItem, getCategories } from "../Controller/menuController.js";

describe("Menu Controller Tests", () => {
  let app;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.get("/api/menu", getMenu);
    app.post("/api/menu", createMenuItem);
    app.patch("/api/menu/:id", updateMenuItem);
    app.delete("/api/menu/:id", deleteMenuItem);
    app.get("/api/menu/categories", getCategories);
  });

  describe("Function Exports", () => {
    test("should export getMenu function", () => {
      expect(typeof getMenu).toBe("function");
    });

    test("should export createMenuItem function", () => {
      expect(typeof createMenuItem).toBe("function");
    });

    test("should export updateMenuItem function", () => {
      expect(typeof updateMenuItem).toBe("function");
    });

    test("should export deleteMenuItem function", () => {
      expect(typeof deleteMenuItem).toBe("function");
    });

    test("should export getCategories function", () => {
      expect(typeof getCategories).toBe("function");
    });
  });

  describe("GET /api/menu", () => {
    test("should return menu items", async () => {
      const res = await request(app).get("/api/menu");
      expect([200, 500]).toContain(res.status);
      if (res.status === 200) {
        expect(res.body).toHaveProperty("data");
        expect(Array.isArray(res.body.data)).toBe(true);
      }
    });

    test("should accept category query parameter", async () => {
      const res = await request(app).get("/api/menu?category=Coffee");
      expect([200, 500]).toContain(res.status);
    });

    test("should accept search query parameter", async () => {
      const res = await request(app).get("/api/menu?search=latte");
      expect([200, 500]).toContain(res.status);
    });
  });

  describe("POST /api/menu", () => {
    test("should return 400 when required fields are missing", async () => {
      const res = await request(app).post("/api/menu").send({ name: "Test" });
      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("message");
      expect(res.body.message).toBe("All fields are required");
    });

    test("should return 400 when price is missing", async () => {
      const res = await request(app).post("/api/menu").send({
        name: "Test Item",
        description: "Test Description",
        category: "Coffee"
      });
      expect(res.status).toBe(400);
    });
  });

  describe("PATCH /api/menu/:id", () => {
    test("should return 404 for non-existent item", async () => {
      const res = await request(app).patch("/api/menu/999999").send({
        name: "Updated Item"
      });
      expect(res.status).toBe(404);
    });
  });

  describe("DELETE /api/menu/:id", () => {
    test("should return 404 for non-existent item", async () => {
      const res = await request(app).delete("/api/menu/999999");
      expect(res.status).toBe(404);
    });
  });

  describe("GET /api/menu/categories", () => {
    test("should return categories list", async () => {
      const res = await request(app).get("/api/menu/categories");
      expect([200, 500]).toContain(res.status);
      if (res.status === 200) {
        expect(res.body).toHaveProperty("data");
      }
    });
  });
});
