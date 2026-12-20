module.exports = (err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);

  const status = err.status || 500;
  const wantsJson =
    req.xhr ||
    req.headers.accept?.includes("application/json") ||
    req.headers["content-type"]?.includes("application/json");

  const message = status === 500 ? "Something went wrong" : err.message;
  if (wantsJson) return res.status(status).json({ error: message });
  res.status(status).send(message);
};