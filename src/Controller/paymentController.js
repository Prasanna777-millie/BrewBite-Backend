import { Payment } from "../Model/paymentModel.js";
import { Order } from "../Model/orderModel.js";
import { User } from "../Model/userModel.js";
import { Notification } from "../Model/notificationModel.js";
import { emitNotification } from "../socket.js";
import crypto from "crypto";

const ALLOWED_METHODS = ["COD", "KHALTI", "ESEWA"];

const API_BASE_URL = process.env.API_BASE_URL || "http://localhost:5000/api";
const FRONTEND_BASE_URL = process.env.FRONTEND_BASE_URL || "http://localhost:5173";

const esewaConfig = {
  merchantId: process.env.ESEWA_MERCHANT_ID || "EPAYTEST",
  secret: process.env.ESEWA_SECRET || "8gBm/:&EnhH.1/q",
  esewaPaymentUrl:
    process.env.ESEWA_PAYMENT_URL ||
    "https://rc-epay.esewa.com.np/api/epay/main/v2/form",
  statusCheckUrl:
    process.env.ESEWA_STATUS_CHECK_URL ||
    "https://rc.esewa.com.np/api/epay/transaction/status/",
  successUrl: process.env.ESEWA_SUCCESS_URL || `${API_BASE_URL}/payments/success`,
  failureUrl: process.env.ESEWA_FAILURE_URL || `${API_BASE_URL}/payments/failure`,
};

function generateHmacSha256Hash(data, secret) {
  if (!data || !secret) {
    throw new Error("Both data and secret are required to generate a hash.");
  }
  return crypto.createHmac("sha256", secret).update(data).digest("base64");
}

function buildSignatureStringFromSignedFields(payload) {
  const signedFieldNames = String(payload?.signed_field_names || "").trim();
  if (!signedFieldNames) return "";

  const fields = signedFieldNames
    .split(",")
    .map((f) => f.trim())
    .filter(Boolean);

  return fields
    .map((field) => `${field}=${payload?.[field] ?? ""}`)
    .join(",");
}

function safeDecodeEsewaData(dataParam) {
  try {
    const decoded = Buffer.from(String(dataParam), "base64").toString("utf8");
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

function redirectFailure(res, message) {
  return res.redirect(
    `${FRONTEND_BASE_URL}/payment-failure?message=${encodeURIComponent(message)}`
  );
}

async function notifyPaymentSuccess(payment, amountForMessage) {
  const userId = payment.Order?.userId;
  if (!userId) return;

  const amount = amountForMessage ?? payment.amount;

  const userNotif = await Notification.create({
    userId,
    title: "Payment Successful",
    message: `Your payment of NPR ${amount} for Order #${payment.orderId} was successful.`,
    type: "Orders",
    link: `/dashboard/order/${payment.orderId}`,
  });
  emitNotification(userId, userNotif.toJSON());

  const user = await User.findByPk(userId);
  const admins = await User.findAll({ where: { role: "ADMIN" } });

  for (const admin of admins) {
    const adminNotif = await Notification.create({
      userId: admin.id,
      title: "Payment Received",
      message: `${user?.firstName || "Customer"} paid NPR ${amount} for Order #${payment.orderId}`,
      type: "Orders",
      link: "/admin/orders",
    });
    emitNotification(admin.id, adminNotif.toJSON());
  }
}

async function verifyEsewaStatus({ transactionUuid, totalAmount, productCode }) {
  const query = new URLSearchParams({
    product_code: String(productCode),
    total_amount: String(totalAmount),
    transaction_uuid: String(transactionUuid),
  });

  const url = `${esewaConfig.statusCheckUrl}?${query.toString()}`;
  const response = await fetch(url, { method: "GET" });

  if (!response.ok) {
    throw new Error(`eSewa status check failed with HTTP ${response.status}`);
  }

  return response.json();
}

async function findPaymentByTransactionUuid(transactionUuid) {
  const asNumber = Number(transactionUuid);

  if (Number.isInteger(asNumber) && String(asNumber) === String(transactionUuid)) {
    return Payment.findByPk(asNumber, { include: [Order] });
  }

  return Payment.findOne({
    where: { reference: String(transactionUuid) },
    include: [Order],
  });
}

export const initiatePayment = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { orderId, method } = req.body;

    if (!userId) return res.status(401).send({ message: "Unauthorized" });
    if (!orderId || !method) {
      return res.status(400).send({ message: "Order ID and method are required" });
    }
    if (!ALLOWED_METHODS.includes(method)) {
      return res.status(400).send({ message: "Invalid payment method" });
    }

    const order = await Order.findOne({ where: { id: orderId, userId } });
    if (!order) return res.status(404).send({ message: "Order not found" });

    const payment = await Payment.create({
      orderId: order.id,
      method,
      status: "PENDING",
      amount: order.totalAmount,
    });

    if (method === "COD") {
      order.paymentStatus = "COD";
      await order.save();
      return res.status(201).send({ data: payment, message: "Payment initiated" });
    }

    if (method === "ESEWA") {
      const transactionUuid = `PAY-${payment.id}-${Date.now()}`;
      payment.reference = transactionUuid;
      await payment.save();

      const paymentData = {
        amount: String(order.totalAmount),
        tax_amount: "0",
        total_amount: String(order.totalAmount),
        transaction_uuid: transactionUuid,
        product_code: esewaConfig.merchantId,
        product_service_charge: "0",
        product_delivery_charge: "0",
        success_url: esewaConfig.successUrl,
        failure_url: esewaConfig.failureUrl,
        signed_field_names: "total_amount,transaction_uuid,product_code",
      };

      const signatureString = buildSignatureStringFromSignedFields(paymentData);
      const signature = generateHmacSha256Hash(signatureString, esewaConfig.secret);

      return res.status(201).send({
        data: { ...paymentData, signature },
        paymentUrl: esewaConfig.esewaPaymentUrl,
        message: "Payment initiated",
      });
    }

    res.status(201).send({ data: payment, message: "Payment initiated" });
  } catch (e) {
    res.status(500).send({ message: e.message });
  }
};

// Temporary confirm endpoint (simulate gateway verification)
export const confirmPayment = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { paymentId, status, reference } = req.body;

    if (!userId) return res.status(401).send({ message: "Unauthorized" });
    if (!paymentId || !status) {
      return res.status(400).send({ message: "Payment ID and status are required" });
    }

    const payment = await Payment.findByPk(paymentId, { include: [Order] });
    if (!payment || payment.Order?.userId !== userId) {
      return res.status(404).send({ message: "Payment not found" });
    }

    payment.status = status;
    payment.reference = reference || payment.reference;
    await payment.save();

    if (status === "SUCCESS") {
      payment.Order.paymentStatus = "PAID";
      await payment.Order.save();
      await notifyPaymentSuccess(payment, payment.amount);
    }

    res.status(200).send({ data: payment, message: "Payment updated" });
  } catch (e) {
    res.status(500).send({ message: e.message });
  }
};

export const paymentSuccess = async (req, res) => {
  try {
    const rawData = req.query?.data;

    let transactionUuid;
    let amount;
    let reference;

    if (rawData) {
      const parsed = safeDecodeEsewaData(rawData);
      if (!parsed) {
        return redirectFailure(res, "Invalid eSewa callback payload");
      }

      const signatureString = buildSignatureStringFromSignedFields(parsed);
      const expectedSignature = generateHmacSha256Hash(signatureString, esewaConfig.secret);

      if (expectedSignature !== parsed.signature) {
        return redirectFailure(res, "Invalid eSewa callback signature");
      }

      const callbackStatus = String(parsed.status || "").toUpperCase();
      if (!["COMPLETE", "SUCCESS"].includes(callbackStatus)) {
        return redirectFailure(res, "Payment was not completed");
      }

      transactionUuid = parsed.transaction_uuid;
      amount = parsed.total_amount;
      reference = parsed.transaction_code || parsed.ref_id || null;

      try {
        const verifyResult = await verifyEsewaStatus({
          transactionUuid,
          totalAmount: amount,
          productCode: parsed.product_code || esewaConfig.merchantId,
        });

        const verifyStatus = String(verifyResult?.status || "").toUpperCase();
        if (!["COMPLETE", "SUCCESS"].includes(verifyStatus)) {
          return redirectFailure(res, "Payment verification failed");
        }

        reference =
          reference ||
          verifyResult?.ref_id ||
          verifyResult?.transaction_code ||
          null;
      } catch (verifyError) {
        return redirectFailure(res, verifyError.message || "Payment verification failed");
      }
    } else {
      // Backward-compatible fallback for old callback query params
      transactionUuid = req.query?.oid;
      amount = req.query?.amt;
      reference = req.query?.refId;
    }

    if (!transactionUuid) {
      return redirectFailure(res, "Invalid payment data");
    }

    const payment = await findPaymentByTransactionUuid(transactionUuid);
    if (!payment) {
      return redirectFailure(res, "Payment not found");
    }

    if (payment.status !== "SUCCESS") {
      payment.status = "SUCCESS";
      payment.reference = reference || payment.reference;
      await payment.save();
    }

    if (payment.Order?.paymentStatus !== "PAID") {
      payment.Order.paymentStatus = "PAID";
      await payment.Order.save();
    }

    await notifyPaymentSuccess(payment, amount || payment.amount);

    return res.redirect(
      `${FRONTEND_BASE_URL}/payment-success?orderId=${payment.orderId}&amount=${encodeURIComponent(
        amount || payment.amount
      )}`
    );
  } catch (e) {
    return redirectFailure(res, e.message || "Payment callback failed");
  }
};

export const paymentFailure = async (req, res) => {
  try {
    let transactionUuid = req.query?.oid;

    if (!transactionUuid && req.query?.data) {
      const parsed = safeDecodeEsewaData(req.query.data);
      transactionUuid = parsed?.transaction_uuid;
    }

    if (transactionUuid) {
      const payment = await findPaymentByTransactionUuid(transactionUuid);
      if (payment && payment.status !== "SUCCESS") {
        payment.status = "FAILED";
        await payment.save();
      }
    }

    return redirectFailure(res, "Payment failed");
  } catch (e) {
    return redirectFailure(res, e.message || "Payment failed");
  }
};
