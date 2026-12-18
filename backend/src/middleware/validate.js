const mongoose = require("mongoose");

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isValidObjectId(id) {
  return typeof id === "string" && mongoose.Types.ObjectId.isValid(id);
}

function pickFields(source, allowedKeys) {
  const result = {};
  if (!source || typeof source !== "object") {
    return result;
  }
  for (const key of allowedKeys) {
    if (Object.prototype.hasOwnProperty.call(source, key)) {
      result[key] = source[key];
    }
  }
  return result;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidEmail(email) {
  return typeof email === "string" && email.length <= 254 && EMAIL_REGEX.test(email.trim());
}

function parseOptionalDueDate(raw) {
  if (raw === undefined) {
    return { provided: false, value: undefined };
  }
  if (raw === null || raw === "") {
    return { provided: true, value: null };
  }
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) {
    return { provided: true, error: "Invalid due date" };
  }
  return { provided: true, value: date };
}

module.exports = {
  escapeRegex,
  isValidObjectId,
  pickFields,
  isValidEmail,
  parseOptionalDueDate,
};
