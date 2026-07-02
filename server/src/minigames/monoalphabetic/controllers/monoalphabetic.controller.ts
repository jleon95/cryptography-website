import { type as arkType, TraversalError } from "arktype";
import type { NextFunction, Request, Response } from "express";
import logger from "../../../../logger.js";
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
    try {
      const validData: NewTextRequest = NewTextRequest.assert(req.body);
      const newSession: NewTextResponse = await this.monoalphabeticService.startNewSession(
        validData.difficultyOptions.keepSpaces,
        validData.difficultyOptions.keepPunctuation,
        validData.sessionData?.sessionId,
      );
      res.json(newSession);
    } catch (error) {
      if (error instanceof TraversalError) {
        logger.error("Invalid request data when creating new monoalphabetic session:", error.name, error.message);
        next(new ValidationError(
          "Invalid request data when creating new monoalphabetic session.",
          "content",
        ));
      }
      next(error);
    }
  };

  public requestHint = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const validData: HintRequest = HintRequest.assert(req.body);
      const hintInfo: HintResponse = await this.monoalphabeticService.generateHint(
        validData.sessionData.sessionId,
        validData.requestedLetter,
      );
      res.json(hintInfo);
    } catch (error) {
      if (error instanceof TraversalError) {
        next(new ValidationError("Invalid request data when requesting hint.", "content"));
      }
      next(error);
    }
  };

  public validateMapping = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const validData: ValidationRequest = ValidationRequest.assert(req.body);
      const validationResult: ValidationResponse = await this.monoalphabeticService.validateMapping(
        validData.sessionData.sessionId,
        validData.letterMapping,
      );
      res.json(validationResult);
    } catch (error) {
      if (error instanceof TraversalError) {
        next(new ValidationError(
          "Invalid request data when validating letter mapping.",
          "content",
        ));
      }
      next(error);
    }
  };

  public updateDifficulty = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const validData: UpdateTextRequest = UpdateTextRequest.assert(req.body);
      const updatedTextInfo: UpdateTextResponse =
        await this.monoalphabeticService.updateTextWithDifficultyOptions(
          validData.sessionData.sessionId,
          validData.difficultyOptions.keepSpaces,
          validData.difficultyOptions.keepPunctuation,
        );
      res.json(updatedTextInfo);
    } catch (error) {
      if (error instanceof TraversalError) {
        next(new ValidationError(
          "Invalid request data when updating text difficulty options.",
          "content",
        ));
      }
      next(error);
    }
  };

  public revealText = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const validData: RevealTextRequest = RevealTextRequest.assert(req.body);
      const originalText = await this.monoalphabeticService.revealText(
        validData.sessionData.sessionId,
      );
      res.json({ originalText } as RevealTextResponse);
    } catch (error) {
      if (error instanceof TraversalError) {
        next(new ValidationError(
          "Invalid request data when revealing monoalphabetic text.",
          "content",
        ));
      }
      next(error);
    }
  };
}
