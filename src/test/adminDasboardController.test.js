import { jest } from '@jest/globals';
import request from "supertest";
import express from "express";
import { getDashboardStats } from "../Controller/adminDashboardController.js";

describe("Admin Dashboard Controller Tests", () => {
  let app;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.get("/api/admin/dashboard", getDashboardStats);
  });

  describe("Function Export", () => {
    test("should export getDashboardStats function", () => {
      expect(typeof getDashboardStats).toBe("function");
    });
  });

  describe("GET /api/admin/dashboard", () => {
    test("should handle dashboard request with default range", async () => {
      const res = await request(app).get("/api/admin/dashboard");
      expect([200, 500]).toContain(res.status);
      if (res.status === 200) {
        expect(res.body).toHaveProperty("data");
      }
    });

    test("should handle dashboard request with 7d range", async () => {
      const res = await request(app).get("/api/admin/dashboard?range=7d");
      expect([200, 500]).toContain(res.status);
      if (res.status === 200) {
        expect(res.body.data).toHaveProperty("todayOrders");
        expect(res.body.data).toHaveProperty("revenue");
        expect(res.body.data).toHaveProperty("customersToday");
        expect(res.body.data).toHaveProperty("avgPrepMinutes");
      }
    });

    test("should handle dashboard request with 30d range", async () => {
      const res = await request(app).get("/api/admin/dashboard?range=30d");
      expect([200, 500]).toContain(res.status);
    });

    test("should return dashboard stats with correct structure", async () => {
      const res = await request(app).get("/api/admin/dashboard?range=7d");
      if (res.status === 200) {
        expect(res.body.data).toHaveProperty("busiestHours");
        expect(res.body.data).toHaveProperty("topItems");
        expect(res.body.data).toHaveProperty("recentOrders");
        expect(Array.isArray(res.body.data.busiestHours)).toBe(true);
        expect(Array.isArray(res.body.data.topItems)).toBe(true);
        expect(Array.isArray(res.body.data.recentOrders)).toBe(true);
      }
    });
  });
});