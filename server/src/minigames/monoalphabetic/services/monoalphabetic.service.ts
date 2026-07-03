import { MonoalphabeticNoHintsLeftError } from "../../../core/errors/errors.js";
import { env as validEnv } from "../../../env.js";
import type { LetterMapping, ValidatedLetterMapping } from "../dtos/logic.dto.js";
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
  constructor(private monoalphabeticRepository: IMonoalphabeticRepository) {}

  public async startNewSession(
    keepSpaces: boolean,
    keepPunctuation: boolean,
    logger,
  ): Promise<StartNewSessionResponse> {
    logger.info("Service: Starting new monoalphabetic session.");
    const numberOfTextsInDatabase =
      await this.monoalphabeticRepository.getNumberOfTextsInDatabase();
    const randomTextIndex = Math.floor(Math.random() * numberOfTextsInDatabase) + 1;
    logger.debug(
      `Service: Randomly selected text index ${randomTextIndex} for new monoalphabetic session.`,
      { randomTextIndex },
    );
    const newText = await this.monoalphabeticRepository.getTextByOffset(randomTextIndex);
    const encryptedTextInfo = createNewEncryptedText(newText, keepSpaces, keepPunctuation);
    const newSessionId = crypto.randomUUID();
    const expirationDate = createExpirationDate();
    await this.monoalphabeticRepository.createSession(
      newSessionId,
      expirationDate,
      randomTextIndex,
      encryptedTextInfo.letterMapping,
    );
    logger.info(
      `Service: Successfully started new monoalphabetic session ${newSessionId}.`,
      { newSessionId },
    );
    return {
      encryptedText: encryptedTextInfo.encryptedText,
      sessionData: { sessionId: newSessionId, expirationDate: expirationDate },
    };
  }

  public async generateHint(
    sessionId: string,
    requestedLetter: string,
    logger,
  ): Promise<GenerateHintResponse> {
    logger.info(`Service: Generating hint for monoalphabetic session ${sessionId}.`, { sessionId });
    const currentSession: GetSessionResponse =
      await this.monoalphabeticRepository.getSessionById(sessionId);
    if (currentSession.hintsUsed >= validEnv.MAX_HINTS) {
      logger.error(
        `Service: Maximum number of hints reached for monoalphabetic session ${sessionId}.`,
        { sessionId },
      );
      throw new MonoalphabeticNoHintsLeftError("Maximum number of hints reached for this session.");
    }
    await this.monoalphabeticRepository.updateSession(sessionId, createExpirationDate(), true);
    const correctLetter: string = findCorrectLetterFromMapping(
      requestedLetter,
      currentSession.encryptionMapping,
    );
    const expirationDate = createExpirationDate();
    this.monoalphabeticRepository.updateSession(sessionId, expirationDate);
    logger.info(`Service: Successfully generated hint for monoalphabetic session ${sessionId}.`, {
      sessionId,
    });
    return { correctLetter, sessionData: { expirationDate: expirationDate } };
  }

  public async validateMapping(
    sessionId: string,
    userMapping: LetterMapping,
    logger,
  ): Promise<ValidateMappingResponse> {
    logger.info(`Service: Validating letter mapping for monoalphabetic session ${sessionId}.`, {
      sessionId,
    });
    const currentSession: GetSessionResponse =
      await this.monoalphabeticRepository.getSessionById(sessionId);
    const correctMapping: LetterMapping = currentSession.encryptionMapping;
    const validatedMapping: ValidatedLetterMapping = validateLetterMapping(
      userMapping,
      correctMapping,
    );
    const expirationDate = createExpirationDate();
    this.monoalphabeticRepository.updateSession(sessionId, expirationDate);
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
    logger,
  ): Promise<UpdateTextWithDifficultyOptionsResponse> {
    logger.info(
      `Service: Updating text difficulty options for monoalphabetic session ${sessionId}.`,
      { sessionId },
    );
    const currentSession: GetSessionResponse =
      await this.monoalphabeticRepository.getSessionById(sessionId);
    const originalText: string = await this.monoalphabeticRepository.getTextById(
      currentSession.originalTextId,
    );
    const newEncryptedTextInfo = createNewEncryptedText(originalText, keepSpaces, keepPunctuation);
    const expirationDate = createExpirationDate();
    this.monoalphabeticRepository.updateSession(sessionId, expirationDate);
    logger.info(
      `Service: Successfully updated text difficulty options for monoalphabetic session ${sessionId}.`,
      { sessionId },
    );
    return { encryptedText: newEncryptedTextInfo.encryptedText, sessionData: { expirationDate } };
  }

  public async revealText(sessionId: string, logger): Promise<string> {
    logger.info(`Service: Revealing original text for monoalphabetic session ${sessionId}.`, {
      sessionId,
    });
    const currentSession: GetSessionResponse =
      await this.monoalphabeticRepository.getSessionById(sessionId);
    const revealedText: string = await this.monoalphabeticRepository.getTextById(
      currentSession.originalTextId,
    );
    logger.info(
      `Service: Successfully revealed original text for monoalphabetic session ${sessionId}.`,
      { sessionId },
    );
    return revealedText;
  }
}
