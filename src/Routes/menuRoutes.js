import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import {
  getMenu,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  getCategories,
} from "../Controller/menuController.js";
import { authenticateToken, requireRole } from "../middleware/auth.js";

const router = express.Router();

const uploadDir = "uploads/menu";
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext).replace(/\s+/g, "-");
    cb(null, `${base}-${Date.now()}${ext}`);
  },
});

const upload = multer({ 
  storage, 
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) return cb(null, true);
    cb(new Error("Only images allowed"));
  }
});

router.get("/", getMenu);
router.get("/categories", getCategories);

router.post("/", authenticateToken, requireRole(["ADMIN"]), upload.single("image"), createMenuItem);
router.patch("/:id", authenticateToken, requireRole(["ADMIN"]), upload.single("image"), updateMenuItem);
router.delete("/:id", authenticateToken, requireRole(["ADMIN"]), deleteMenuItem);

export default router;
