import { User } from "../Model/userModel.js";
import bcrypt from "bcryptjs";
import { generateToken } from "../security/jwt-utils.js";
import { Notification } from "../Model/notificationModel.js";
import { emitNotification } from "../socket.js";
 
/**
 * REGISTER (Normal users only)
 */
export const register = async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      email,
      phone,
      address,
      password,
      favoriteFood,
      howDidYouFindUs,
    } = req.body;
 
    if (
      !firstName ||
      !lastName ||
      !email ||
      !phone ||
      !address ||
      !password ||
      !favoriteFood ||
      !howDidYouFindUs
    ) {
      return res.status(400).send({ message: "All fields are required" });
    }
 
    const existingEmail = await User.findOne({ where: { email } });
    if (existingEmail) {
      return res.status(409).send({ message: "Email already in use" });
    }
 
    const hashedPassword = await bcrypt.hash(password, 10);
 
    const newUser = await User.create({
      firstName,
      lastName,
      email,
      phone,
      address,
      favoriteFood,
      howDidYouFindUs,
      password: hashedPassword,
      role: "CUSTOMER",
    });
 
    const token = generateToken({
      id: newUser.id,
      email: newUser.email,
      role: newUser.role,
    });
 
    const { password: pw, ...userData } = newUser.toJSON();

    // Send welcome notification to user
    const welcomeNotif = await Notification.create({
      userId: newUser.id,
      title: "Welcome to BiteBrew!",
      message: `Hi ${firstName}! Welcome to SmartCafe. Start ordering your favorite items now!`,
      type: "Announcements",
      link: "/dashboard",
    });
    emitNotification(newUser.id, welcomeNotif.toJSON());

    // Notify all admins about new user
    const admins = await User.findAll({ where: { role: "ADMIN" } });
    for (const admin of admins) {
      const adminNotif = await Notification.create({
        userId: admin.id,
        title: "New User Registered",
        message: `${firstName} ${lastName} just registered via ${howDidYouFindUs}`,
        type: "Announcements",
        link: "/admin/customers",
      });
      emitNotification(admin.id, adminNotif.toJSON());
    }
 
    res.status(201).send({
      message: "User registered successfully",
      user: userData,
      role: newUser.role,
      token,
    });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
};
 
/**
 * LOGIN (Admin & User)
 */
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
 
    if (!email || !password) {
      return res.status(400).send({
        message: "Email and password are required",
      });
    }
 
    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(404).send({ message: "User not found" });
    }
 
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).send({ message: "Password is incorrect" });
    }
 
    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });
 
    const { password: pw, ...userData } = user.toJSON();

    // Send login notification to user
    if (user.role === "CUSTOMER") {
      const loginNotif = await Notification.create({
        userId: user.id,
        title: "Welcome back!",
        message: `Hi ${user.firstName}! You've successfully logged in. Happy ordering!`,
        type: "Announcements",
        link: "/dashboard",
      });
      emitNotification(user.id, loginNotif.toJSON());

      // Notify admins about user login
      const admins = await User.findAll({ where: { role: "ADMIN" } });
      for (const admin of admins) {
        const adminNotif = await Notification.create({
          userId: admin.id,
          title: "User Logged In",
          message: `${user.firstName} ${user.lastName} just logged in`,
          type: "Announcements",
          link: "/admin/customers",
        });
        emitNotification(admin.id, adminNotif.toJSON());
      }
    }
 
    res.status(200).send({
      message: "Login successful",
      user: userData,
      role: user.role,
      token,
    });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
};

/**
 * SIMPLE FORGOT PASSWORD
 * Reset using email + favoriteFood answer (no email OTP/link).
 */
export const forgotPasswordSimple = async (req, res) => {
  try {
    const { email, favoriteFood, newPassword } = req.body;

    if (!email || !favoriteFood || !newPassword) {
      return res.status(400).send({
        message: "Email, security answer, and new password are required",
      });
    }

    if (String(newPassword).length < 6) {
      return res.status(400).send({
        message: "New password must be at least 6 characters",
      });
    }

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(404).send({ message: "User not found" });
    }

    const expected = String(user.favoriteFood || "").trim().toLowerCase();
    const provided = String(favoriteFood || "").trim().toLowerCase();

    if (!expected || expected !== provided) {
      return res.status(401).send({ message: "Security answer is incorrect" });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    return res.status(200).send({ message: "Password reset successful" });
  } catch (error) {
    return res.status(500).send({ message: error.message });
  }
};
 
