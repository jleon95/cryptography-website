import { TraversalError } from "arktype";
import type { NextFunction, Request, Response } from "express";
import type { BaseLogger } from "pino";
import { ValidationError } from "../../../core/errors/errors.js";
import { HintRequest, type HintResponse } from "../dtos/request-hint.dto.js";
import { NewTextRequest, type NewTextResponse } from "../dtos/request-new-text.dto.js";
import { RevealTextRequest, type RevealTextResponse } from "../dtos/reveal-text.dto.js";
import { UpdateTextRequest, type UpdateTextResponse } from "../dtos/update-text.dto.js";
import { ValidationRequest, type ValidationResponse } from "../dtos/validate-solution.dto.js";
import type { MonoalphabeticService } from "../services/monoalphabetic.service.js";

export class MonoalphabeticController {
  constructor(private monoalphabeticService: MonoalphabeticService) {}

  public createSession = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const logger: BaseLogger = req.log;
    logger.info("Controller: Received request to create new monoalphabetic session.");
    try {
      const validData: NewTextRequest = NewTextRequest.assert(req.body);
      const newSession: NewTextResponse = await this.monoalphabeticService.startNewSession(
        validData.difficultyOptions.keepSpaces,
        validData.difficultyOptions.keepPunctuation,
        logger,
      );
      res.json(newSession);
      logger.info("Controller: Successfully created new monoalphabetic session.");
    } catch (error) {
      if (error instanceof TraversalError) {
        logger.error("Controller: Invalid request data when creating new monoalphabetic session.");
        return next(
          new ValidationError(
            "Invalid request data when creating new monoalphabetic session.",
            "content",
          ),
        );
      }
      logger.error("Controller: Unexpected error when creating new monoalphabetic session.");
      next(error);
    }
  };

  public requestHint = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const logger: BaseLogger = req.log;
    logger.info("Controller: Received request to generate hint in monoalphabetic session.");
    try {
      const validData: HintRequest = HintRequest.assert(req.body);
      const hintInfo: HintResponse = await this.monoalphabeticService.generateHint(
        validData.sessionData.sessionId,
        validData.requestedLetter,
        logger,
      );
      res.json(hintInfo);
      logger.info("Controller: Successfully generated hint in monoalphabetic session.");
    } catch (error) {
      if (error instanceof TraversalError) {
        logger.error(
          "Controller: Invalid request data when requesting hint in monoalphabetic session.",
        );
        return next(
          new ValidationError(
            "Controller: Invalid request data when requesting hint in monoalphabetic session.",
            "content",
          ),
        );
      }
      logger.error("Controller: Unexpected error when requesting hint in monoalphabetic session.");
      next(error);
    }
  };

  public validateMapping = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    const logger: BaseLogger = req.log;
    logger.info("Controller: Received request to validate monoalphabetic mapping.");
    try {
      const validData: ValidationRequest = ValidationRequest.assert(req.body);
      const validationResult: ValidationResponse = await this.monoalphabeticService.validateMapping(
        validData.sessionData.sessionId,
        validData.letterMapping,
        logger,
      );
      res.json(validationResult);
      logger.info("Controller: Successfully validated monoalphabetic mapping.");
    } catch (error) {
      if (error instanceof TraversalError) {
        logger.error("Controller: Invalid request data when validating letter mapping.");
        return next(
          new ValidationError("Invalid request data when validating letter mapping.", "content"),
        );
      }
      logger.error("Controller: Unexpected error when validating letter mapping.");
      next(error);
    }
  };

  public updateDifficulty = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    const logger: BaseLogger = req.log;
    logger.info("Controller: Received request to update monoalphabetic text difficulty settings.");
    try {
      const validData: UpdateTextRequest = UpdateTextRequest.assert(req.body);
      const updatedTextInfo: UpdateTextResponse =
        await this.monoalphabeticService.updateTextWithDifficultyOptions(
          validData.sessionData.sessionId,
          validData.difficultyOptions.keepSpaces,
          validData.difficultyOptions.keepPunctuation,
          logger,
        );
      res.json(updatedTextInfo);
      logger.info("Controller: Successfully updated monoalphabetic text difficulty settings.");
    } catch (error) {
      if (error instanceof TraversalError) {
        logger.error(
          "Controller: Invalid request data when updating monoalphabetic text difficulty settings.",
        );
        return next(
          new ValidationError(
            "Invalid request data when updating text difficulty options.",
            "content",
          ),
        );
      }
      logger.error(
        "Controller: Unexpected error when updating monoalphabetic text difficulty settings.",
      );
      next(error);
    }
  };

  public revealText = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const logger: BaseLogger = req.log;
    logger.info("Controller: Received request to reveal monoalphabetic text.");
    try {
      const validData: RevealTextRequest = RevealTextRequest.assert(req.body);
      const originalText = await this.monoalphabeticService.revealText(
        validData.sessionData.sessionId,
        logger,
      );
      res.json({ originalText } as RevealTextResponse);
      logger.info("Controller: Successfully revealed monoalphabetic text.");
    } catch (error) {
      if (error instanceof TraversalError) {
        logger.error("Controller: Invalid request data when revealing monoalphabetic text.");
        return next(
          new ValidationError(
            "Invalid request data when revealing monoalphabetic text.",
            "content",
          ),
        );
      }
      logger.error("Controller: Unexpected error when revealing monoalphabetic text.");
      next(error);
    }
  };
}
