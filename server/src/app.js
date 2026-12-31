const cors = require("cors");
const express = require("express");
const { notFound, errorHandler } = require("./middlewares/errorMiddleware");
const authRoutes = require("./routes/authRoutes");
const feedbackTargetRoutes = require("./routes/feedbackTargetRoutes");
const publicRoutes = require("./routes/publicRoutes");
const feedbackRoutes = require("./routes/feedbackRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");

const app = express();

// Allow the frontend to make requests and parse incoming JSON bodies.
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/targets", feedbackTargetRoutes);
app.use("/api/public", publicRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/analytics", analyticsRoutes);

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "FeedbackLens API is running",
  });
});

// Keep these handlers last so they process unmatched routes and errors.
app.use(notFound);
app.use(errorHandler);

module.exports = app;
