export interface ErrorDetail {
  field: string;
  message: string;
}

/**
 * Any error the application raises on purpose.
 * The error middleware trusts `statusCode` and `message` from this class and
 * sends them straight to the client, so everything else can stay a 500.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly errors?: ErrorDetail[];

  constructor(statusCode: number, message: string, errors?: ErrorDetail[]) {
    super(message);

    this.statusCode = statusCode;
    this.errors = errors;

    Object.setPrototypeOf(this, AppError.prototype);
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message: string, errors?: ErrorDetail[]): AppError {
    return new AppError(400, message, errors);
  }

  static unauthorized(message: string): AppError {
    return new AppError(401, message);
  }

  static forbidden(message: string): AppError {
    return new AppError(403, message);
  }

  static notFound(message: string): AppError {
    return new AppError(404, message);
  }

  static conflict(message: string): AppError {
    return new AppError(409, message);
  }
}
