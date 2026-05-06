const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const csv = require("csv-parser");
const { Readable } = require("stream");

// SIGN UP
exports.individualSignup = async (req, res) => {
  try {
    console.log(req.body);

    const { user_id, name, email, password, phone } = req.body;

    // Check existing user
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = await User.create({
      user_id,
      name,
      email,
      password: hashedPassword,
      phone
    });

    // Generate token
    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.status(201).json({
      message: "User created successfully",
      token
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// BULK SIGN UP
exports.bulkSignup = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "CSV file is required" });
    }

    const users = [];
    const results = {
      created: 0,
      skipped: 0,
      errors: [],
    };

    const stream = Readable.from(req.file.buffer);

    stream
      .pipe(csv())
      .on("data", (row) => users.push(row))
      .on("end", async () => {
        for (const row of users) {
          const { name, email, password, role } = row;

          if (!name || !email || !password || !role) {
            results.errors.push({ email, error: "Missing fields" });
            continue;
          }

          const existingUser = await User.findOne({ email });
          if (existingUser) {
            results.skipped++;
            continue;
          }

          const hashedPassword = await bcrypt.hash(password, 10);

          await User.create({
            name,
            email,
            password: hashedPassword,
            role,
          });

          results.created++;
        }

        res.status(201).json({
          message: "Bulk signup completed",
          summary: results,
        });
      });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
