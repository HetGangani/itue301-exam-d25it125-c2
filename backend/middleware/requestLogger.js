/**
 * Global request logger middleware.
 * Records start time and logs method, path, final status code, and duration on response finish.
 */
const requestLogger = (req, res, next) => {
  const startTime = process.hrtime.bigint();
  const requestPath = (req.originalUrl || req.url || '/').split('?')[0];

  res.on('finish', () => {
    const durationMs = Math.round(Number(process.hrtime.bigint() - startTime) / 1e6);
    console.log(`[${req.method}] [${requestPath}] [${res.statusCode}] [${durationMs} ms]`);
  });

  next();
};

module.exports = requestLogger;
