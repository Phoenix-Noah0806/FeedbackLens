const Feedback = require("../models/Feedback");

const ALLOWED_STATUSES = ["new", "under_review", "resolved"];
const FEEDBACK_FIELDS =
  "_id title description rating category customerName customerEmail isAnonymous status target createdAt updatedAt";
const TARGET_FIELDS = "name slug type isActive";

const badRequest = (res, message) =>
  res.status(400).json({ success: false, message });

const isValidObjectId = (value) =>
  typeof value === "string" && /^[0-9a-fA-F]{24}$/.test(value);

const readScalarQuery = (query, key, res) => {
  const value = query[key];
  if (value !== undefined && typeof value !== "string") {
    badRequest(res, `${key} must be provided once as a string`);
    return { valid: false };
  }
  return { valid: true, value };
};

const parsePositiveInteger = (value, defaultValue, maximum) => {
  if (value === undefined) {
    return { valid: true, value: defaultValue };
  }
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
    return { valid: false };
  }

  const integer = BigInt(value);
  if (maximum !== undefined && integer > BigInt(maximum)) {
    return { valid: true, value: maximum };
  }
  if (integer > BigInt(Number.MAX_SAFE_INTEGER)) {
    return { valid: false };
  }

  return { valid: true, value: Number(integer) };
};

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Return only the fields used by the dashboard and blank anonymous identities.
const toFeedbackData = (feedback) => {
  const record = feedback.toObject();
  return {
    _id: record._id,
    title: record.title,
    description: record.description,
    rating: record.rating,
    category: record.category,
    customerName: record.isAnonymous ? "" : record.customerName,
    customerEmail: record.isAnonymous ? "" : record.customerEmail,
    isAnonymous: record.isAnonymous,
    status: record.status,
    target: record.target,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
};

const listFeedback = async (req, res, next) => {
  try {
    const filter = { owner: req.user._id };
    const targetId = readScalarQuery(req.query, "targetId", res);
    if (!targetId.valid) return;
    if (targetId.value !== undefined) {
      if (!isValidObjectId(targetId.value)) {
        return badRequest(res, "targetId must be a valid ObjectId");
      }
      filter.target = targetId.value;
    }

    const status = readScalarQuery(req.query, "status", res);
    if (!status.valid) return;
    if (status.value !== undefined) {
      if (!ALLOWED_STATUSES.includes(status.value)) {
        return badRequest(res, "status is invalid");
      }
      filter.status = status.value;
    }

    const rating = readScalarQuery(req.query, "rating", res);
    if (!rating.valid) return;
    if (rating.value !== undefined) {
      if (!/^[1-5]$/.test(rating.value)) {
        return badRequest(res, "rating must be an integer from 1 to 5");
      }
      filter.rating = Number(rating.value);
    }

    const category = readScalarQuery(req.query, "category", res);
    if (!category.valid) return;
    if (category.value !== undefined) {
      const normalizedCategory = category.value.trim().toLowerCase();
      if (!normalizedCategory) {
        return badRequest(res, "category cannot be empty");
      }
      filter.category = normalizedCategory;
    }

    const isAnonymous = readScalarQuery(req.query, "isAnonymous", res);
    if (!isAnonymous.valid) return;
    if (isAnonymous.value !== undefined) {
      if (isAnonymous.value !== "true" && isAnonymous.value !== "false") {
        return badRequest(res, "isAnonymous must be true or false");
      }
      filter.isAnonymous = isAnonymous.value === "true";
    }

    const search = readScalarQuery(req.query, "search", res);
    if (!search.valid) return;
    let searchText;
    if (search.value !== undefined) {
      searchText = search.value.trim();
      if (searchText.length > 120) {
        return badRequest(res, "search must be 120 characters or fewer");
      }
      if (!searchText) {
        searchText = undefined;
      }
    }

    const requestedPage = readScalarQuery(req.query, "page", res);
    if (!requestedPage.valid) return;
    const pageResult = parsePositiveInteger(requestedPage.value, 1);
    if (!pageResult.valid) {
      return badRequest(res, "page must be a positive integer");
    }

    const requestedLimit = readScalarQuery(req.query, "limit", res);
    if (!requestedLimit.valid) return;
    const limitResult = parsePositiveInteger(requestedLimit.value, 20, 100);
    if (!limitResult.valid) {
      return badRequest(res, "limit must be a positive integer");
    }

    const page = pageResult.value;
    const limit = limitResult.value;
    const skip = (page - 1) * limit;
    if (!Number.isSafeInteger(skip)) {
      return badRequest(res, "page is too large");
    }

    // The search alternatives remain grouped together and AND with other filters.
    if (searchText) {
      const expression = new RegExp(escapeRegex(searchText), "i");
      filter.$or = [
        { title: expression },
        { description: expression },
      ];
    }

    const [total, feedback] = await Promise.all([
      Feedback.countDocuments(filter),
      Feedback.find(filter)
        .select(FEEDBACK_FIELDS)
        .populate("target", TARGET_FIELDS)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    return res.status(200).json({
      success: true,
      count: feedback.length,
      total,
      page,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
      data: feedback.map(toFeedbackData),
    });
  } catch (error) {
    return next(error);
  }
};

const getFeedbackById = async (req, res, next) => {
  try {
    const { feedbackId } = req.params;
    if (!isValidObjectId(feedbackId)) {
      return badRequest(res, "feedbackId must be a valid ObjectId");
    }

    const feedback = await Feedback.findOne({
      _id: feedbackId,
      owner: req.user._id,
    })
      .select(FEEDBACK_FIELDS)
      .populate("target", TARGET_FIELDS);

    if (!feedback) {
      return res.status(404).json({
        success: false,
        message: "Feedback not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: toFeedbackData(feedback),
    });
  } catch (error) {
    return next(error);
  }
};

const updateFeedbackStatus = async (req, res, next) => {
  try {
    const { feedbackId } = req.params;
    if (!isValidObjectId(feedbackId)) {
      return badRequest(res, "feedbackId must be a valid ObjectId");
    }

    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return badRequest(res, "A JSON object is required");
    }

    const unexpectedFields = Object.keys(body).filter(
      (field) => field !== "status"
    );
    if (unexpectedFields.length > 0) {
      return badRequest(res, "Only status can be updated");
    }
    if (!ALLOWED_STATUSES.includes(body.status)) {
      return badRequest(res, "status is invalid");
    }

    const feedback = await Feedback.findOneAndUpdate(
      { _id: feedbackId, owner: req.user._id },
      { $set: { status: body.status } },
      { new: true, runValidators: true }
    )
      .select(FEEDBACK_FIELDS)
      .populate("target", TARGET_FIELDS);

    if (!feedback) {
      return res.status(404).json({
        success: false,
        message: "Feedback not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Feedback status updated",
      data: toFeedbackData(feedback),
    });
  } catch (error) {
    return next(error);
  }
};

const deleteFeedback = async (req, res, next) => {
  try {
    const { feedbackId } = req.params;
    if (!isValidObjectId(feedbackId)) {
      return badRequest(res, "feedbackId must be a valid ObjectId");
    }

    const deleted = await Feedback.findOneAndDelete({
      _id: feedbackId,
      owner: req.user._id,
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Feedback not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Feedback deleted successfully",
      data: { _id: deleted._id },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  listFeedback,
  getFeedbackById,
  updateFeedbackStatus,
  deleteFeedback,
};
