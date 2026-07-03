import type { PrismaClient } from "@prisma/client";
import type { BaseLogger } from "pino";
import type { FullLetterMapping } from "../../dtos/logic.dto.js";

export type GetSessionResponse = {
  encryptionMapping: FullLetterMapping;
  expirationDate: Date;
  hintsUsed: number;
  originalTextId: number;
};

export type GetTextByOffsetResponse = {
  id: number;
  text: string;
};

export interface IMonoalphabeticRepository {
  getNumberOfTextsInDatabase(logger: BaseLogger, tx?: PrismaClient): Promise<number>;

  getTextByOffset(
    offset: number,
    logger: BaseLogger,
    tx?: PrismaClient,
  ): Promise<GetTextByOffsetResponse>;

  getTextById(textId: number, logger: BaseLogger, tx?: PrismaClient): Promise<string>;

  createSession(
    sessionId: string,
    expirationDate: Date,
    originalTextId: number,
    encryptionMapping: FullLetterMapping,
    logger: BaseLogger,
    tx?: PrismaClient,
  ): Promise<void>;

  getSessionById(
    sessionId: string,
    logger: BaseLogger,
    tx?: PrismaClient,
  ): Promise<GetSessionResponse>;

  updateSession(
    sessionId: string,
    expirationDate: Date,
    logger: BaseLogger,
    isHintConsumed?: boolean,
    tx?: PrismaClient,
  ): Promise<void>;

  deleteSession(sessionId: string, logger: BaseLogger, tx?: PrismaClient): Promise<void>;

  deleteSessionsOlderThan(expirationDate: Date, logger: BaseLogger, tx?: PrismaClient): Promise<void>;
}
