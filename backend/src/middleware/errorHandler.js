function notFound(_req, res) {
  return res.status(404).json({ message: "Route not found" });
}

function errorHandler(err, _req, res, _next) {
  if (err && err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON payload" });
  }

  if (err && err.name === "CastError") {
    return res.status(400).json({ message: "Invalid resource identifier" });
  }

  if (err && err.name === "ValidationError") {
    const firstKey = Object.keys(err.errors || {})[0];
    const message = firstKey ? err.errors[firstKey].message : "Validation failed";
    return res.status(400).json({ message });
  }

  if (err && err.code === 11000) {
    return res.status(409).json({ message: "An account with this email already exists" });
  }

  if (err && (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError")) {
    return res.status(401).json({ message: "Invalid or expired session" });
  }

  const status = err && Number.isInteger(err.statusCode) ? err.statusCode : 500;
  const message =
    status >= 500 ? "Internal server error" : err.message || "Request failed";

  if (status >= 500) {
    console.error("[Taskboard] Unhandled error:", err);
  }

  return res.status(status).json({ message });
}

module.exports = { notFound, errorHandler };
