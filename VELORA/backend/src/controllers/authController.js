import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Profile from "../models/Profile.js";
import asyncHandler from "../utils/asyncHandler.js";
import { httpError } from "../utils/httpError.js";
import { activeSubscription } from "../utils/subscription.js";

const sign = (u) =>
  jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const emailLc = String(email).toLowerCase();
  if (await User.exists({ email: emailLc })) throw httpError(409, "Email already registered");
  const user = await User.create({ name, email: emailLc, password });
  await Profile.create({ user: user._id, name: user.name });
  res.status(201).json({ token: sign(user), user: publicUser(user) });
});

export const login = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email).toLowerCase() }).select("+password");
  if (!user || !(await user.matches(String(req.body.password)))) throw httpError(401, "Invalid email or password");
  if (user.isBlocked) throw httpError(403, "This account has been blocked");
  res.json({ token: sign(user), user: publicUser(user) });
});

export const me = asyncHandler(async (req, res) => {
  const subscription = await activeSubscription(req.user._id);
  res.json({ user: publicUser(req.user), subscription });
});
