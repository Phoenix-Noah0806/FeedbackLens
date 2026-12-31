const express = require("express");
const {
  getPublicTargetBySlug,
  submitFeedback,
} = require("../controllers/feedbackController");

const router = express.Router();

router.get("/targets/:slug", getPublicTargetBySlug);
router.post("/targets/:slug/feedback", submitFeedback);

module.exports = router;
