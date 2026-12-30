const express = require("express");
const {
  createTarget,
  getTargets,
  getTargetById,
  updateTarget,
  updateTargetStatus,
} = require("../controllers/feedbackTargetController");
const { protect } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(protect);

router.route("/").post(createTarget).get(getTargets);
router.patch("/:targetId/status", updateTargetStatus);
router
  .route("/:targetId")
  .get(getTargetById)
  .patch(updateTarget);

module.exports = router;
