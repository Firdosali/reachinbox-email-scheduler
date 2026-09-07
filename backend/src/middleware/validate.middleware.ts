import { NextFunction, Request, Response } from "express";
import { AnyZodObject, ZodError } from "zod";
import { AppError } from "./error.middleware";

type Source = "body" | "query" | "params";

export function validate(schema: AnyZodObject, source: Source = "body") {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      const parsed = schema.parse(req[source]);
      (req as any)[source] = parsed;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        return next(
          new AppError("Validation failed", 422, err.flatten())
        );
      }
      next(err);
    }
  };
}