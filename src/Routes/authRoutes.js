import express from "express";
import { register, login, forgotPasswordSimple } from "../Controller/authController.js";
 
const router = express.Router();
 
router.post("/register", register);
router.post("/login", login);
router.post("/forgot-password-simple", forgotPasswordSimple);
 
export default router;
 
