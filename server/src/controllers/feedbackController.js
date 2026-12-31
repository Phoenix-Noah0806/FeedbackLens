const Feedback = require("../models/Feedback");
const FeedbackTarget = require("../models/FeedbackTarget");

const CATEGORIES_BY_TARGET_TYPE = {
  physical_product: [
    "quality",
    "design",
    "durability",
    "pricing",
    "general",
  ],
  digital_application: [
    "bug_report",
    "feature_request",
    "ui_ux",
    "performance",
    "general",
  ],
};

const ALLOWED_BODY_FIELDS = [
  "title",
  "description",
  "rating",
  "category",
  "customerName",
  "customerEmail",
  "isAnonymous",
];

const badRequest = (res, message) =>
  res.status(400).json({ success: false, message });

const inactiveTarget = (res) =>
  res.status(403).json({
    success: false,
    message: "This feedback target is currently inactive",
    isActive: false,
  });

const findPublicTarget = async (slug) => {
  const normalizedSlug =
    typeof slug === "string" ? slug.trim().toLowerCase() : "";
  return FeedbackTarget.findOne({ slug: normalizedSlug });
};

const getPublicTargetBySlug = async (req, res, next) => {
  try {
    const target = await findPublicTarget(req.params.slug);
    if (!target) {
      return res.status(404).json({
        success: false,
        message: "Feedback target not found",
      });
    }
    if (!target.isActive) {
      return inactiveTarget(res);
    }

    const allowedCategories = CATEGORIES_BY_TARGET_TYPE[target.type];
    return res.status(200).json({
      success: true,
      data: {
        _id: target._id,
        name: target.name,
        slug: target.slug,
        type: target.type,
        category: target.category,
        description: target.description,
        isActive: target.isActive,
        allowedCategories,
      },
    });
  } catch (error) {
    return next(error);
  }
};

const submitFeedback = async (req, res, next) => {
  try {
    const target = await findPublicTarget(req.params.slug);
    if (!target) {
      return res.status(404).json({
        success: false,
        message: "Feedback target not found",
      });
    }
    if (!target.isActive) {
      return inactiveTarget(res);
    }

    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return badRequest(res, "A JSON object is required");
    }

    const unexpectedFields = Object.keys(body).filter(
      (field) => !ALLOWED_BODY_FIELDS.includes(field)
    );
    if (unexpectedFields.length > 0) {
      return badRequest(res, "Request contains unsupported fields");
    }

    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (!title) {
      return badRequest(res, "Title is required");
    }
    if (title.length > 120) {
      return badRequest(res, "Title must be 120 characters or fewer");
    }

    const description =
      typeof body.description === "string" ? body.description.trim() : "";
    if (!description) {
      return badRequest(res, "Description is required");
    }
    if (description.length > 1000) {
      return badRequest(res, "Description must be 1000 characters or fewer");
    }

    if (!Number.isInteger(body.rating) || body.rating < 1 || body.rating > 5) {
      return badRequest(res, "Rating must be an integer between 1 and 5");
    }

    if (typeof body.category !== "string" || !body.category.trim()) {
      return badRequest(res, "Category is required");
    }

    const category = body.category.trim().toLowerCase();
    const allowedCategories = CATEGORIES_BY_TARGET_TYPE[target.type];
    if (!allowedCategories || !allowedCategories.includes(category)) {
      return badRequest(res, "Category is not valid for this feedback target");
    }

    const isAnonymous = body.isAnonymous === undefined ? false : body.isAnonymous;
    if (typeof isAnonymous !== "boolean") {
      return badRequest(res, "isAnonymous must be a boolean");
    }

    if (
      body.customerName !== undefined &&
      typeof body.customerName !== "string"
    ) {
      return badRequest(res, "Customer name must be a string");
    }
    if (
      body.customerEmail !== undefined &&
      typeof body.customerEmail !== "string"
    ) {
      return badRequest(res, "Customer email must be a string");
    }

    const submittedCustomerName =
      typeof body.customerName === "string" ? body.customerName.trim() : "";
    const submittedCustomerEmail =
      typeof body.customerEmail === "string"
        ? body.customerEmail.trim().toLowerCase()
        : "";

    if (submittedCustomerName.length > 100) {
      return badRequest(res, "Customer name must be 100 characters or fewer");
    }
    if (submittedCustomerEmail.length > 160) {
      return badRequest(res, "Customer email must be 160 characters or fewer");
    }
    if (
      submittedCustomerEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(submittedCustomerEmail)
    ) {
      return badRequest(res, "Customer email must be a valid email address");
    }

    const feedback = await Feedback.create({
      target: target._id,
      owner: target.owner,
      title,
      description,
      rating: body.rating,
      category,
      customerName: isAnonymous ? "" : submittedCustomerName,
      customerEmail: isAnonymous ? "" : submittedCustomerEmail,
      isAnonymous,
      status: "new",
    });

    return res.status(201).json({
      success: true,
      message: "Feedback submitted successfully",
      data: {
        _id: feedback._id,
        title: feedback.title,
        rating: feedback.rating,
        category: feedback.category,
        createdAt: feedback.createdAt,
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { getPublicTargetBySlug, submitFeedback };
