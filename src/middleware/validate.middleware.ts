import { RequestHandler } from 'express';
import { ZodType } from 'zod';

interface RequestSchemas {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
}

/**
 * Validates the parts of a request a route cares about before the controller
 * runs. A failed parse throws a ZodError, which the error middleware turns
 * into a 400 with a field-by-field `errors` array.
 *
 * Only `body` is written back (Zod strips unknown keys, so a client cannot
 * smuggle extra fields into an insert). `params` and `query` are validated but
 * left as they are, because Express exposes `query` through a getter.
 */
export const validate = (schemas: RequestSchemas): RequestHandler => {
  return (req, _res, next) => {
    try {
      if (schemas.params) {
        schemas.params.parse(req.params);
      }

      if (schemas.query) {
        schemas.query.parse(req.query);
      }

      if (schemas.body) {
        req.body = schemas.body.parse(req.body ?? {});
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};
