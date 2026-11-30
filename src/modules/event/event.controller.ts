import { Request, Response } from 'express';
import { getAuthUser } from '../../middleware/auth.middleware';
import { catchAsync } from '../../utils/catchAsync';
import { sendResponse } from '../../utils/sendResponse';
import * as eventService from './event.service';
import { CreateEventInput, UpdateEventInput } from './event.types';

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

export const getEventById = catchAsync(async (req: Request, res: Response) => {
  // The id is already known to be digits, so Number() cannot produce NaN here.
  const event = await eventService.getEventById(Number(req.params.id));

  sendResponse(res, {
    statusCode: 200,
    message: 'Event retrieved successfully',
    data: event,
  });
});

export const updateEvent = catchAsync(async (req: Request, res: Response) => {
  const user = getAuthUser(req);
  const event = await eventService.updateEvent(
    Number(req.params.id),
    req.body as UpdateEventInput,
    user.id
  );

  sendResponse(res, {
    statusCode: 200,
    message: 'Event updated successfully',
    data: event,
  });
});

export const deleteEvent = catchAsync(async (req: Request, res: Response) => {
  const user = getAuthUser(req);
  await eventService.deleteEvent(Number(req.params.id), user.id);

  sendResponse(res, {
    statusCode: 200,
    message: 'Event deleted successfully',
    data: null,
  });
});
