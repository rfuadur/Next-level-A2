import { Request, Response } from 'express';
import { catchAsync } from '../../utils/catchAsync';
import { sendResponse } from '../../utils/sendResponse';
import * as authService from './auth.service';
import { LoginInput, SignupInput } from './auth.types';

export const signup = catchAsync(async (req: Request, res: Response) => {
  const user = await authService.signup(req.body as SignupInput);

  sendResponse(res, {
    statusCode: 201,
    message: 'User registered successfully',
    data: user,
  });
});

export const login = catchAsync(async (req: Request, res: Response) => {
  const result = await authService.login(req.body as LoginInput);

  sendResponse(res, {
    statusCode: 200,
    message: 'Login successful',
    data: result,
  });
});
