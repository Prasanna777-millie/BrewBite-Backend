import express from "express";
import { authenticateToken } from "../middleware/auth.js";
import { initiatePayment, confirmPayment, paymentSuccess, paymentFailure } from "../Controller/paymentController.js";

const router = express.Router();

router.post("/initiate", authenticateToken, initiatePayment);
router.post("/confirm", authenticateToken, confirmPayment);
router.get("/success", paymentSuccess);
router.get("/failure", paymentFailure);

export default router;
