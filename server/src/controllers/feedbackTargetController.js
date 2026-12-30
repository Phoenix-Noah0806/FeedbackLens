const crypto = require("crypto");
const mongoose = require("mongoose");
const slugify = require("slugify");
const FeedbackTarget = require("../models/FeedbackTarget");

const ALLOWED_TYPES = ["physical_product", "digital_application"];
const EDITABLE_FIELDS = ["name", "type", "category", "description"];
const MAX_SLUG_ATTEMPTS = 5;

const isValidType = (type) => ALLOWED_TYPES.includes(type);

const isValidTargetId = (id) => mongoose.Types.ObjectId.isValid(id);

const badRequest = (res, message) =>
  res.status(400).json({ success: false, message });

const notFound = (res) =>
  res.status(404).json({ success: false, message: "Feedback target not found" });

const isDuplicateKeyError = (error) => error && error.code === 11000;

const createUniqueSlug = async (name) => {
  const baseSlug = slugify(name, { lower: true, strict: true }) || "target";

  if (!(await FeedbackTarget.exists({ slug: baseSlug }))) {
    return baseSlug;
  }

  for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt += 1) {
    const slug = `${baseSlug}-${crypto.randomBytes(3).toString("hex")}`;
    if (!(await FeedbackTarget.exists({ slug }))) {
      return slug;
    }
  }

  return null;
};

const createTarget = async (req, res, next) => {
  try {
    const body = req.body || {};
    const name = typeof body.name === "string" ? body.name.trim() : "";

    if (!name) {
      return badRequest(res, "Target name is required");
    }
    if (name.length > 120) {
      return badRequest(res, "Target name must be 120 characters or fewer");
    }
    if (!isValidType(body.type)) {
      return badRequest(
        res,
        "Target type must be physical_product or digital_application"
      );
    }
    if (body.category !== undefined && typeof body.category !== "string") {
      return badRequest(res, "Category must be a string");
    }
    if (body.description !== undefined && typeof body.description !== "string") {
      return badRequest(res, "Description must be a string");
    }
    if (
      typeof body.description === "string" &&
      body.description.trim().length > 500
    ) {
      return badRequest(res, "Description must be 500 characters or fewer");
    }

    for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt += 1) {
      const slug = await createUniqueSlug(name);
      if (!slug) {
        break;
      }

      try {
        const target = await FeedbackTarget.create({
          owner: req.user._id,
          name,
          slug,
          type: body.type,
          category: body.category,
          description: body.description,
        });

        return res.status(201).json({ success: true, data: target });
      } catch (error) {
        if (!isDuplicateKeyError(error)) {
          throw error;
        }
      }
    }

    return res.status(409).json({
      success: false,
      message: "Could not create a unique target slug. Please try again",
    });
  } catch (error) {
    return next(error);
  }
};

const getTargets = async (req, res, next) => {
  try {
    const targets = await FeedbackTarget.find({ owner: req.user._id }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: targets.length,
      data: targets,
    });
  } catch (error) {
    return next(error);
  }
};

const getTargetById = async (req, res, next) => {
  try {
    const { targetId } = req.params;
    if (!isValidTargetId(targetId)) {
      return badRequest(res, "Invalid feedback target ID");
    }

    const target = await FeedbackTarget.findOne({
      _id: targetId,
      owner: req.user._id,
    });
    if (!target) {
      return notFound(res);
    }

    return res.status(200).json({ success: true, data: target });
  } catch (error) {
    return next(error);
  }
};

const updateTarget = async (req, res, next) => {
  try {
    const { targetId } = req.params;
    if (!isValidTargetId(targetId)) {
      return badRequest(res, "Invalid feedback target ID");
    }

    const body = req.body || {};
    const disallowedFields = Object.keys(body).filter(
      (field) => !EDITABLE_FIELDS.includes(field)
    );
    if (disallowedFields.length > 0) {
      return badRequest(
        res,
        "Only name, type, category, and description can be updated"
      );
    }

    const updates = {};
    if (Object.prototype.hasOwnProperty.call(body, "name")) {
      if (typeof body.name !== "string" || !body.name.trim()) {
        return badRequest(res, "Target name is required");
      }
      if (body.name.trim().length > 120) {
        return badRequest(res, "Target name must be 120 characters or fewer");
      }
      updates.name = body.name.trim();
    }

    if (Object.prototype.hasOwnProperty.call(body, "type")) {
      if (!isValidType(body.type)) {
        return badRequest(
          res,
          "Target type must be physical_product or digital_application"
        );
      }
      updates.type = body.type;
    }

    for (const field of ["category", "description"]) {
      if (Object.prototype.hasOwnProperty.call(body, field)) {
        if (typeof body[field] !== "string") {
          return badRequest(res, `${field} must be a string`);
        }
        if (field === "description" && body[field].trim().length > 500) {
          return badRequest(res, "Description must be 500 characters or fewer");
        }
        updates[field] = body[field];
      }
    }

    const target = await FeedbackTarget.findOneAndUpdate(
      { _id: targetId, owner: req.user._id },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!target) {
      return notFound(res);
    }

    return res.status(200).json({ success: true, data: target });
  } catch (error) {
    return next(error);
  }
};

const updateTargetStatus = async (req, res, next) => {
  try {
    const { targetId } = req.params;
    if (!isValidTargetId(targetId)) {
      return badRequest(res, "Invalid feedback target ID");
    }
    if (typeof req.body?.isActive !== "boolean") {
      return badRequest(res, "isActive must be true or false");
    }

    const target = await FeedbackTarget.findOneAndUpdate(
      { _id: targetId, owner: req.user._id },
      { $set: { isActive: req.body.isActive } },
      { new: true, runValidators: true }
    );
    if (!target) {
      return notFound(res);
    }

    return res.status(200).json({ success: true, data: target });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createTarget,
  getTargets,
  getTargetById,
  updateTarget,
  updateTargetStatus,
};
