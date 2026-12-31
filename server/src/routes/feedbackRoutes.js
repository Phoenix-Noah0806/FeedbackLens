const express = require("express");
const {
  listFeedback,
  getFeedbackById,
  updateFeedbackStatus,
  deleteFeedback,
} = require("../controllers/feedbackManagementController");
const { protect } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", listFeedback);
router.get("/:feedbackId", getFeedbackById);
router.patch("/:feedbackId/status", updateFeedbackStatus);
router.delete("/:feedbackId", deleteFeedback);

module.exports = router;
