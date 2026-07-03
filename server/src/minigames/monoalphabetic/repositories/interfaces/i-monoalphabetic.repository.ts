import type { PrismaClient } from "@prisma/client";
import type { LetterMapping } from "../../dtos/logic.dto.js";

export type GetSessionResponse = {
  encryptionMapping: LetterMapping;
  expirationDate: Date;
  hintsUsed: number;
  originalTextId: number;
};

export interface IMonoalphabeticRepository {
  getNumberOfTextsInDatabase(logger, tx?: PrismaClient): Promise<number>;

  getTextByOffset(offset: number, logger, tx?: PrismaClient): Promise<string>;

  getTextById(textId: number, logger, tx?: PrismaClient): Promise<string>;

  createSession(
    sessionId: string,
    expirationDate: Date,
    originalTextId: number,
    encryptionMapping: LetterMapping,
    logger,
    tx?: PrismaClient,
  ): Promise<void>;

  getSessionById(sessionId: string, logger, tx?: PrismaClient): Promise<GetSessionResponse>;

  updateSession(
    sessionId: string,
    expirationDate: Date,
    logger,
    isHintConsumed?: boolean,
    tx?: PrismaClient,
  ): Promise<void>;

  deleteSession(sessionId: string, logger, tx?: PrismaClient): Promise<void>;
}
