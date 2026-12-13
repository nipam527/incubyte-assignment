// An error that carries an HTTP status code, so the error middleware
// knows how to respond (400 bad input, 409 conflict, 401 unauthorised...).
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
  }
}

module.exports = AppError;