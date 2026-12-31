const mongoose = require("mongoose");
const Feedback = require("../models/Feedback");
const FeedbackTarget = require("../models/FeedbackTarget");

const badRequest = (res, message) =>
  res.status(400).json({ success: false, message });

const getDashboardAnalytics = async (req, res, next) => {
  try {
    const ownerId = req.user._id;
    const match = { owner: ownerId };
    const targetId = req.query.targetId;

    if (targetId !== undefined) {
      if (
        typeof targetId !== "string" ||
        !/^[0-9a-fA-F]{24}$/.test(targetId)
      ) {
        return badRequest(res, "targetId must be a valid ObjectId");
      }
      match.target = new mongoose.Types.ObjectId(targetId);
    }

    const [analytics] = await Feedback.aggregate([
      { $match: match },
      {
        $facet: {
          summary: [
            {
              $group: {
                _id: null,
                totalFeedback: { $sum: 1 },
                averageRating: { $avg: "$rating" },
              },
            },
            {
              $project: {
                _id: 0,
                totalFeedback: 1,
                averageRating: { $round: ["$averageRating", 2] },
              },
            },
          ],
          statusCounts: [
            { $group: { _id: "$status", count: { $sum: 1 } } },
          ],
          categoryDistribution: [
            { $group: { _id: "$category", count: { $sum: 1 } } },
            {
              $project: {
                _id: 0,
                category: "$_id",
                count: 1,
              },
            },
            { $sort: { count: -1, category: 1 } },
          ],
          targetDistribution: [
            {
              $group: {
                _id: "$target",
                count: { $sum: 1 },
                averageRating: { $avg: "$rating" },
              },
            },
            {
              $lookup: {
                from: FeedbackTarget.collection.name,
                let: { targetId: "$_id", feedbackOwner: ownerId },
                pipeline: [
                  {
                    $match: {
                      $expr: {
                        $and: [
                          { $eq: ["$_id", "$$targetId"] },
                          { $eq: ["$owner", "$$feedbackOwner"] },
                        ],
                      },
                    },
                  },
                  {
                    $project: {
                      _id: 0,
                      name: 1,
                      slug: 1,
                      type: 1,
                      isActive: 1,
                    },
                  },
                ],
                as: "target",
              },
            },
            { $unwind: "$target" },
            {
              $project: {
                _id: 0,
                targetId: "$_id",
                name: "$target.name",
                slug: "$target.slug",
                type: "$target.type",
                isActive: "$target.isActive",
                count: 1,
                averageRating: { $round: ["$averageRating", 2] },
              },
            },
            { $sort: { count: -1, name: 1, targetId: 1 } },
          ],
        },
      },
    ]);

    const summary =
      analytics && analytics.summary.length > 0
        ? analytics.summary[0]
        : { totalFeedback: 0, averageRating: 0 };

    const statusCounts = {
      new: 0,
      under_review: 0,
      resolved: 0,
    };
    if (analytics) {
      for (const item of analytics.statusCounts) {
        if (Object.prototype.hasOwnProperty.call(statusCounts, item._id)) {
          statusCounts[item._id] = item.count;
        }
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        totalFeedback: summary.totalFeedback,
        averageRating: summary.averageRating,
        statusCounts,
        categoryDistribution: analytics
          ? analytics.categoryDistribution
          : [],
        targetDistribution: analytics ? analytics.targetDistribution : [],
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { getDashboardAnalytics };
