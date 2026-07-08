import { Prisma, type PrismaClient } from "@prisma/client";
import type { BaseLogger } from "pino";
import { AppError, ConflictError, NotFoundError } from "../../../core/errors/errors.js";
import { env as validEnv } from "../../../env.js";
import type { PrismaTx } from "../../../prisma/prisma-tx.js";
import type { FullLetterMapping } from "../dtos/logic.dto.js";
import type {
  GetSessionResponse,
  GetTextByOffsetResponse,
  IMonoalphabeticRepository,
} from "./interfaces/i-monoalphabetic.repository.js";

export class MonoalphabeticRepository implements IMonoalphabeticRepository {
  constructor(private prisma: PrismaClient) {}

  public async getNumberOfTextsInDatabase(logger: BaseLogger, tx?: PrismaTx): Promise<number> {
    const client = tx || this.prisma;
    try {
      const count = await client.originalText.count();
      logger.info(`Repository: Fetched number of texts (${count}) from database.`);
      return count;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        logger.error("Repository: Failed to get number of texts in database.");
        throw new NotFoundError("Failed to get number of texts in database.");
      }
      throw new AppError("Failed to get number of texts in database.", 500, false);
    }
  }

  public async getTextByOffset(
    offset: number,
    logger: BaseLogger,
    tx?: PrismaTx,
  ): Promise<GetTextByOffsetResponse> {
    const client = tx || this.prisma;
    try {
      const [randomTextRecord] = await client.originalText.findMany({
        skip: offset - 1,
        take: 1,
      });
      logger.info(`Repository: Fetched monoalphabetic text by offset ${offset}.`, { offset });
      if (!randomTextRecord) {
        logger.error(
          `Repository: Monoalphabetic text with offset ${offset} not found in database.`,
          { offset },
        );
        throw new NotFoundError("Monoalphabetic text not found in database.");
      }
      logger.debug(`Repository: Fetched monoalphabetic text with ${offset} from database.`, {
        offset,
      });
      return {
        id: randomTextRecord.id,
        text: randomTextRecord.content,
      };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        logger.error(
          `Repository: Monoalphabetic text with offset ${offset} not found in database.`,
          { offset },
        );
        throw new NotFoundError("Monoalphabetic text not found in database.");
      } else {
        throw new AppError("Failed to get monoalphabetic text from database.", 500, false);
      }
    }
  }

  public async getTextById(textId: number, logger: BaseLogger, tx?: PrismaTx): Promise<string> {
    const client = tx || this.prisma;
    try {
      const textRecord = await client.originalText.findUniqueOrThrow({
        where: {
          id: textId,
        },
      });
      logger.info(`Repository: Fetched monoalphabetic text by ID ${textId}.`, { textId });
      return textRecord.content;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2025") {
          logger.error(`Repository: Monoalphabetic text with ID ${textId} not found in database.`, {
            textId,
          });
          throw new NotFoundError("Monoalphabetic text not found.");
        }
      }
      throw new AppError("Failed to get monoalphabetic text from database.", 500, false);
    }
  }

  public async createSession(
    sessionId: string,
    expirationDate: Date,
    originalTextId: number,
    encryptionMapping: FullLetterMapping,
    logger: BaseLogger,
    tx?: PrismaTx,
  ): Promise<void> {
    const client = tx || this.prisma;
    try {
      await client.monoalphabeticSession.create({
        data: {
          encryptionMapping: encryptionMapping,
          expirationDate: expirationDate,
          hintsUsed: 0,
          maxHints: validEnv.MAX_HINTS,
          originalTextId: originalTextId,
          sessionId: sessionId,
        },
      });
      logger.info(
        `Repository: Created new monoalphabetic session with ID ${sessionId} and expiration date ${expirationDate}.`,
        { sessionId, expirationDate },
      );
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2002") {
          logger.error(`Repository: Monoalphabetic session with ID ${sessionId} already exists.`, {
            sessionId,
          });
          throw new ConflictError(`Monoalphabetic session already exists.`);
        } else if (error.code === "P2003") {
          logger.error(`Repository: Monoalphabetic text with ID ${originalTextId} not found.`, {
            originalTextId,
          });
          throw new NotFoundError(`Monoalphabetic text not found.`);
        }
      }
      throw new AppError("Failed to create monoalphabetic session.", 500, false);
    }
  }

  public async getSessionById(
    sessionId: string,
    logger: BaseLogger,
    tx?: PrismaTx,
  ): Promise<GetSessionResponse> {
    const client = tx || this.prisma;
    try {
      const session = await client.monoalphabeticSession.findUniqueOrThrow({
        where: {
          sessionId,
        },
        select: {
          encryptionMapping: true,
          expirationDate: true,
          hintsUsed: true,
          originalTextId: true,
        },
      });
      logger.info(`Repository: Fetched monoalphabetic session with ID ${sessionId}.`, {
        sessionId,
      });
      return {
        encryptionMapping: session.encryptionMapping,
        expirationDate: session.expirationDate,
        hintsUsed: session.hintsUsed,
        originalTextId: session.originalTextId,
      } as GetSessionResponse;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2025") {
          logger.error(`Repository: Monoalphabetic session with ID ${sessionId} not found.`, {
            sessionId,
          });
          throw new NotFoundError("Monoalphabetic session not found.");
        }
      }
      throw new AppError("Failed to get monoalphabetic session.", 500, false);
    }
  }

  public async updateSession(
    sessionId: string,
    expirationDate: Date,
    logger: BaseLogger,
    isHintConsumed?: boolean,
    tx?: PrismaTx,
  ): Promise<void> {
    const client = tx || this.prisma;
    try {
      await client.monoalphabeticSession.update({
        where: {
          sessionId,
        },
        data: {
          hintsUsed: { increment: isHintConsumed ? 1 : 0 },
          expirationDate: expirationDate,
        },
      });
      logger.info(
        `Repository: Updated monoalphabetic session with ID ${sessionId}. Hints used: ${isHintConsumed ? 1 : 0}.`,
        { sessionId, isHintConsumed },
      );
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2025") {
          logger.error(`Repository: Monoalphabetic session with ID ${sessionId} not found.`, {
            sessionId,
          });
          throw new NotFoundError("Monoalphabetic session not found.");
        }
      }
      throw new AppError("Failed to update monoalphabetic session.", 500, false);
    }
  }

  public async deleteSession(sessionId: string, logger: BaseLogger, tx?: PrismaTx): Promise<void> {
    const client = tx || this.prisma;
    try {
      await client.monoalphabeticSession.delete({
        where: {
          sessionId: sessionId,
        },
      });
      logger.info(`Repository: Deleted monoalphabetic session with ID ${sessionId}.`, {
        sessionId,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2025") {
          logger.error(`Repository: Monoalphabetic session with ID ${sessionId} not found.`, {
            sessionId,
          });
          throw new NotFoundError("Monoalphabetic session not found.");
        }
      }
      throw new AppError("Failed to delete monoalphabetic session.", 500, false);
    }
  }

  public async deleteSessionsOlderThan(
    expirationDate: Date,
    logger: BaseLogger,
    tx?: PrismaTx,
  ): Promise<void> {
    const client = tx || this.prisma;
    try {
      const { count } = await client.monoalphabeticSession.deleteMany({
        where: {
          expirationDate: {
            lt: expirationDate,
          },
        },
      });
      logger.info(
        `Repository: Deleted ${count} monoalphabetic sessions older than ${expirationDate}.`,
        {
          count,
          expirationDate,
        },
      );
    } catch (_error) {
      logger.error(
        `Repository: Failed to delete monoalphabetic sessions older than ${expirationDate}.`,
        {
          expirationDate,
        },
      );
      throw new AppError("Failed to delete monoalphabetic sessions.", 500, false);
    }
  }
}
