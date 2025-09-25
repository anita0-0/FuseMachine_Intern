import { z } from "zod";
import catchErrors from "../utils/catchError";
import { Request, Response } from "express";
import User from "../models/user";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../constants/env";

// Register
const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  confirmPassword: z.string().min(6),
  userAgent: z.string().optional(),
}).refine(data => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

export const registerHandler = catchErrors(async (req: Request, res: Response) => {
  const data = registerSchema.parse({ ...req.body, userAgent: req.headers["user-agent"] });

  // Check if user exists
  const existingUser = await User.findOne({ email: data.email });
  if (existingUser) return res.status(400).json({ message: "User already exists" });

  const user = new User({ email: data.email, password: data.password });
  await user.save();

  // Create JWT token
  const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: "1d" });

  res.status(201).json({ message: "User registered successfully", token });
});

// Login
export const loginHandler = catchErrors(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });
  if (!user) return res.status(400).json({ message: "User not found" });

  const isMatch = await user.comparePassword(password);
  if (!isMatch) return res.status(400).json({ message: "Invalid credentials" });

  const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: "1d" });
  res.json({ message: "Login successful", token });
});
