import type { PrismaClient } from "@prisma/client";
import type { BaseLogger } from "pino";
import { MonoalphabeticNoHintsLeftError } from "../../../core/errors/errors.js";
import { env as validEnv } from "../../../env.js";
import type {
  FullLetterMapping,
  PartialLetterMapping,
  ValidatedLetterMapping,
} from "../dtos/logic.dto.js";
import type {
  GetSessionResponse,
  IMonoalphabeticRepository,
} from "../repositories/interfaces/i-monoalphabetic.repository.js";
import {
  createExpirationDate,
  createNewEncryptedText,
  findCorrectLetterFromMapping,
  validateLetterMapping,
} from "./monoalphabetic.logic.js";

export type StartNewSessionResponse = {
  encryptedText: string;
  sessionData: {
    sessionId: string;
    expirationDate: Date;
  };
};

export type GenerateHintResponse = {
  correctLetter: string;
  sessionData: {
    expirationDate: Date;
  };
};

export type UpdateTextWithDifficultyOptionsResponse = {
  encryptedText: string;
  sessionData: {
    expirationDate: Date;
  };
};

export type ValidateMappingResponse = {
  validatedLetterMapping: ValidatedLetterMapping;
  sessionData: {
    expirationDate: Date;
  };
};

export class MonoalphabeticService {
  constructor(
    private monoalphabeticRepository: IMonoalphabeticRepository,
    private prisma: PrismaClient,
  ) {}

  public async startNewSession(
    keepSpaces: boolean,
    keepPunctuation: boolean,
    logger: BaseLogger,
  ): Promise<StartNewSessionResponse> {
    logger.info("Service: Starting new monoalphabetic session.");
    const numberOfTextsInDatabase =
      await this.monoalphabeticRepository.getNumberOfTextsInDatabase(logger);
    const randomTextOffset = Math.floor(Math.random() * numberOfTextsInDatabase) + 1;
    logger.debug(
      `Service: Randomly selected text offset ${randomTextOffset} for new monoalphabetic session.`,
      { randomTextOffset },
    );
    const newTextInfo = await this.monoalphabeticRepository.getTextByOffset(
      randomTextOffset,
      logger,
    );
    logger.debug(`Service: Fetched new text with offset ${randomTextOffset}.`, {
      randomTextOffset,
    });
    const encryptedTextInfo = createNewEncryptedText(newTextInfo.text, keepSpaces, keepPunctuation);
    logger.debug(
      `Service: Encrypted text. Kept spaces: ${keepSpaces}. Kept punctuation: ${keepPunctuation}.`,
      { keepSpaces, keepPunctuation },
    );
    const newSessionId = crypto.randomUUID();
    const expirationDate = createExpirationDate();
    await this.monoalphabeticRepository.createSession(
      newSessionId,
      expirationDate,
      newTextInfo.id,
      encryptedTextInfo.letterMapping,
      logger,
    );
    logger.info(`Service: Successfully started new monoalphabetic session ${newSessionId}.`, {
      newSessionId,
    });
    return {
      encryptedText: encryptedTextInfo.encryptedText,
      sessionData: { sessionId: newSessionId, expirationDate: expirationDate },
    };
  }

  public async generateHint(
    sessionId: string,
    requestedLetter: string,
    logger: BaseLogger,
  ): Promise<GenerateHintResponse> {
    logger.info(`Service: Generating hint for monoalphabetic session ${sessionId}.`, { sessionId });
    const currentSession: GetSessionResponse = await this.monoalphabeticRepository.getSessionById(
      sessionId,
      logger,
    );
    logger.debug(
      `Service: Hints already used for monoalphabetic session ${sessionId}: ${currentSession.hintsUsed}.`,
      { sessionId, hintsUsed: currentSession.hintsUsed },
    );
    if (currentSession.hintsUsed >= validEnv.MAX_HINTS) {
      logger.error(
        `Service: Maximum number of hints reached for monoalphabetic session ${sessionId}.`,
        { sessionId },
      );
      throw new MonoalphabeticNoHintsLeftError("Maximum number of hints reached for this session.");
    }
    const expirationDate = createExpirationDate();
    await this.monoalphabeticRepository.updateSession(sessionId, expirationDate, logger, true);
    const correctLetter: string = findCorrectLetterFromMapping(
      requestedLetter,
      currentSession.encryptionMapping,
    );
    logger.info(`Service: Successfully generated hint for monoalphabetic session ${sessionId}.`, {
      sessionId,
    });
    return { correctLetter, sessionData: { expirationDate: expirationDate } };
  }

  public async validateMapping(
    sessionId: string,
    userMapping: PartialLetterMapping,
    logger: BaseLogger,
  ): Promise<ValidateMappingResponse> {
    logger.info(`Service: Validating letter mapping for monoalphabetic session ${sessionId}.`, {
      sessionId,
    });
    const currentSession: GetSessionResponse = await this.monoalphabeticRepository.getSessionById(
      sessionId,
      logger,
    );
    const correctMapping: FullLetterMapping = currentSession.encryptionMapping;
    const validatedMapping: ValidatedLetterMapping = validateLetterMapping(
      userMapping,
      correctMapping,
    );
    const expirationDate = createExpirationDate();
    await this.monoalphabeticRepository.updateSession(sessionId, expirationDate, logger);
    logger.info(
      `Service: Successfully validated letter mapping for monoalphabetic session ${sessionId}.`,
      { sessionId },
    );
    return {
      validatedLetterMapping: validatedMapping,
      sessionData: { expirationDate: expirationDate },
    };
  }

  public async updateTextWithDifficultyOptions(
    sessionId: string,
    keepSpaces: boolean,
    keepPunctuation: boolean,
    logger: BaseLogger,
  ): Promise<UpdateTextWithDifficultyOptionsResponse> {
    logger.info(
      `Service: Updating text difficulty options for monoalphabetic session ${sessionId}.`,
      { sessionId },
    );
    const currentSession: GetSessionResponse = await this.monoalphabeticRepository.getSessionById(
      sessionId,
      logger,
    );
    const originalText: string = await this.monoalphabeticRepository.getTextById(
      currentSession.originalTextId,
      logger,
    );
    const newEncryptedTextInfo = createNewEncryptedText(
      originalText,
      keepSpaces,
      keepPunctuation,
      currentSession.encryptionMapping,
    );
    const expirationDate = createExpirationDate();
    await this.monoalphabeticRepository.updateSession(sessionId, expirationDate, logger);
    logger.info(
      `Service: Successfully updated text difficulty options for monoalphabetic session ${sessionId}.`,
      { sessionId },
    );
    return { encryptedText: newEncryptedTextInfo.encryptedText, sessionData: { expirationDate } };
  }

  public async revealText(sessionId: string, logger: BaseLogger): Promise<string> {
    logger.info(`Service: Revealing original text for monoalphabetic session ${sessionId}.`, {
      sessionId,
    });
    const currentSession: GetSessionResponse = await this.monoalphabeticRepository.getSessionById(
      sessionId,
      logger,
    );
    return this.prisma.$transaction(async (tx) => {
      const revealedText: string = await this.monoalphabeticRepository.getTextById(
        currentSession.originalTextId,
        logger,
        tx,
      );
      logger.debug(
        `Service: Successfully retrieved original text for monoalphabetic session ${sessionId}.`,
        { sessionId },
      );
      await this.monoalphabeticRepository.deleteSession(sessionId, logger, tx);
      logger.debug(`Service: Successfully deleted monoalphabetic session ${sessionId}.`, {
        sessionId,
      });
      logger.info(
        `Service: Successfully revealed original text for monoalphabetic session ${sessionId}.`,
        {
          sessionId,
        },
      );
      return revealedText;
    });
  }

  public async deleteExpiredSessions(logger: BaseLogger): Promise<void> {
    logger.info("Service: Deleting expired monoalphabetic sessions.");
    await this.monoalphabeticRepository.deleteSessionsOlderThan(new Date(), logger);
    logger.info("Service: Successfully deleted expired monoalphabetic sessions.");
  }
}
