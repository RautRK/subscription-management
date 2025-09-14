export class StatusError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    if (details) this.details = details;
  }
}

export function notFound(_req, _res, next) {
  next(new StatusError(404, "Not Found"));
}

export function errorHandler(err, _req, res, _next) {
  const status = err.status || 500;
  const payload = {
    status,
    message: err.message || "Internal Server Error",
  };
  if (err.details) payload.details = err.details;
  res.status(status).json(payload);
}
