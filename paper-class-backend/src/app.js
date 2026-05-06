const express = require("express");
const cors = require("cors");
const path = require("path");
const authRoutes = require("./routes/authRoutes");
const chatRoutes = require("./routes/chatRoutes");
const classRoutes = require("./routes/classRoutes");
const crewRoutes = require("./routes/crewRoutes");
const studentRoutes = require("./routes/studentRoutes");
const forumRoutes = require("./routes/forumRoutes");

const app = express();

// Middleware
app.use(
  cors({
    origin: 'http://localhost:3000',
    credentials: true
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

//routes
app.use("/api/auth", authRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/tutor", classRoutes);
app.use("/api/crew", crewRoutes);
app.use("/api/student", studentRoutes);
app.use("/api/forum", forumRoutes);

// Temporary root route (optional, just for testing)
app.get("/", (req, res) => {
  res.send("Backend is running");
});

module.exports = app;
