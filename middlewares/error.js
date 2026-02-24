function notFound(req, res) {
  return res.status(404).json({ error: "Route not found" });
}

// If you throw errors with { status, message }, we’ll standardize responses here.
function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  const message = err.message || "Internal Server Error";
  return res.status(status).json({ error: message });
}

module.exports = { notFound, errorHandler };
