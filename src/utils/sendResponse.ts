import { Response } from 'express';

interface ResponsePayload<T> {
  statusCode: number;
  message: string;
  data: T;
}

/**
 * Every successful response leaves the API in the same shape:
 * { success, message, data }
 */
export const sendResponse = <T>(
  res: Response,
  { statusCode, message, data }: ResponsePayload<T>
): void => {
  res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};
