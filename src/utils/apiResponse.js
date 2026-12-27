export function sendSuccess(res, statusCode = 200, data = {}, message = "OK") {
  return res.status(statusCode).json({
    success: true,
    message,
    ...data,
  });
}

export function createHttpError(statusCode, message, code = "ERROR") {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}
