import { Request, Response } from 'express';
import { getAuthUser } from '../../middleware/auth.middleware';
import { catchAsync } from '../../utils/catchAsync';
import { sendResponse } from '../../utils/sendResponse';
import * as eventService from './event.service';
import { CreateEventInput } from './event.types';

export const createEvent = catchAsync(async (req: Request, res: Response) => {
  const user = getAuthUser(req);
  const event = await eventService.createEvent(
    req.body as CreateEventInput,
    user.id
  );

  sendResponse(res, {
    statusCode: 201,
    message: 'Event created successfully',
    data: event,
  });
});

export const getEvents = catchAsync(async (req: Request, res: Response) => {
  const search =
    typeof req.query.search === 'string' ? req.query.search : undefined;
  const events = await eventService.getEvents(search);

  sendResponse(res, {
    statusCode: 200,
    message: 'Events retrieved successfully',
    data: events,
  });
});
