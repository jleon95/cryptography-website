import type { BaseLogger } from "pino";
import type { PrismaTx } from "../../../../prisma/prisma-tx.js";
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
  getNumberOfTextsInDatabase(logger: BaseLogger, tx?: PrismaTx): Promise<number>;

  getTextByOffset(
    offset: number,
    logger: BaseLogger,
    tx?: PrismaTx,
  ): Promise<GetTextByOffsetResponse>;

  getTextById(textId: number, logger: BaseLogger, tx?: PrismaTx): Promise<string>;

  createSession(
    sessionId: string,
    expirationDate: Date,
    originalTextId: number,
    encryptionMapping: FullLetterMapping,
    logger: BaseLogger,
    tx?: PrismaTx,
  ): Promise<void>;

  getSessionById(sessionId: string, logger: BaseLogger, tx?: PrismaTx): Promise<GetSessionResponse>;

  updateSession(
    sessionId: string,
    expirationDate: Date,
    logger: BaseLogger,
    isHintConsumed?: boolean,
    tx?: PrismaTx,
  ): Promise<void>;

  deleteSession(sessionId: string, logger: BaseLogger, tx?: PrismaTx): Promise<void>;

  deleteSessionsOlderThan(expirationDate: Date, logger: BaseLogger, tx?: PrismaTx): Promise<void>;
}
