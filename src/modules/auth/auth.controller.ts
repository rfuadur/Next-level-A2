import { Request, Response } from 'express';
import { catchAsync } from '../../utils/catchAsync';
import { sendResponse } from '../../utils/sendResponse';
import * as authService from './auth.service';
import { SignupInput } from './auth.types';

export const signup = catchAsync(async (req: Request, res: Response) => {
  const user = await authService.signup(req.body as SignupInput);

  sendResponse(res, {
    statusCode: 201,
    message: 'User registered successfully',
    data: user,
  });
});
