import { Prisma, type PrismaClient } from "@prisma/client";
import type { BaseLogger } from "pino";
import { AppError, ConflictError, NotFoundError } from "../../../core/errors/errors.js";
import { env as validEnv } from "../../../env.js";
import type { FullLetterMapping } from "../dtos/logic.dto.js";
import type {
  GetSessionResponse,
  GetTextByOffsetResponse,
  IMonoalphabeticRepository,
} from "./interfaces/i-monoalphabetic.repository.js";

export class MonoalphabeticRepository implements IMonoalphabeticRepository {
  constructor(private prisma: PrismaClient) {}

  public async getNumberOfTextsInDatabase(logger: BaseLogger, tx = this.prisma): Promise<number> {
    logger.info("Repository: Fetching number of texts in database.");
    try {
      const count = await tx.originalText.count();
      logger.debug(`Repository: Fetched number of texts (${count}) from database.`);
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
    tx = this.prisma,
  ): Promise<GetTextByOffsetResponse> {
    logger.info(`Repository: Fetching monoalphabetic text by offset ${offset}.`, { offset });
    try {
      const [randomTextRecord] = await tx.originalText.findMany({
        skip: offset - 1,
        take: 1,
      });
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

  public async getTextById(textId: number, logger: BaseLogger, tx = this.prisma): Promise<string> {
    logger.info(`Repository: Fetching monoalphabetic text by ID ${textId}.`, { textId });
    try {
      const textRecord = await tx.originalText.findUniqueOrThrow({
        where: {
          id: textId,
        },
      });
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
    tx = this.prisma,
  ): Promise<void> {
    logger.info(
      `Repository: Creating new monoalphabetic session with ID ${sessionId} and expiration date ${expirationDate}.`,
      { sessionId, expirationDate },
    );
    try {
      await tx.monoalphabeticSession.create({
        data: {
          encryptionMapping: encryptionMapping,
          expirationDate: expirationDate,
          hintsUsed: 0,
          maxHints: validEnv.MAX_HINTS,
          originalTextId: originalTextId,
          sessionId: sessionId,
        },
      });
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
    tx = this.prisma,
  ): Promise<GetSessionResponse> {
    logger.info(`Repository: Fetching monoalphabetic session by ID ${sessionId}.`, { sessionId });
    try {
      const session = await tx.monoalphabeticSession.findUniqueOrThrow({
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
      logger.debug(`Repository: Fetched monoalphabetic session with ID ${sessionId}.`, {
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
    tx = this.prisma,
  ): Promise<void> {
    logger.info(`Repository: Updating monoalphabetic session with ID ${sessionId}.`, { sessionId });
    try {
      await tx.monoalphabeticSession.update({
        where: {
          sessionId,
        },
        data: {
          hintsUsed: { increment: isHintConsumed ? 1 : 0 },
          expirationDate: expirationDate,
        },
      });
      logger.debug(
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

  public async deleteSession(sessionId: string, logger: BaseLogger, tx = this.prisma): Promise<void> {
    logger.info(`Repository: Deleting monoalphabetic session with ID ${sessionId}.`, { sessionId });
    try {
      await tx.monoalphabeticSession.delete({
        where: {
          sessionId: sessionId,
        },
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

  public async deleteSessionsOlderThan(expirationDate: Date, logger: BaseLogger, tx = this.prisma): Promise<void> {
    logger.info(`Repository: Deleting monoalphabetic sessions older than ${expirationDate}.`, {
      expirationDate,
    });
    try {
      const { count } = await tx.monoalphabeticSession.deleteMany({
        where: {
          expirationDate: {
            lt: expirationDate,
          },
        },
      });
      logger.info(`Repository: Deleted ${count} monoalphabetic sessions older than ${expirationDate}.`, {
        count,
        expirationDate,
      });
    } catch (_error) {
      logger.error(`Repository: Failed to delete monoalphabetic sessions older than ${expirationDate}.`, {
        expirationDate,
      });
      throw new AppError("Failed to delete monoalphabetic sessions.", 500, false);
    }
  }
}
