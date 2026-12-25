export function sendResponse(
  res,
  {
    statusCode = 200,
    message = 'Request completed successfully',
    data = {},
    meta = null,
  } = {}
) {
  return res.status(statusCode).json({
    success: true,
    statusCode,
    message,
    data,
    meta,
  });
}

export default sendResponse;
