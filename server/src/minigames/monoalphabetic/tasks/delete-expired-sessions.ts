import schedule from "node-schedule";
import logger from "../../../../logger.js";
import { env as validEnv } from "../../../env.js";
import type { MonoalphabeticService } from "../services/monoalphabetic.service.js";

export class SessionCleanupTask {
  constructor(private monoalphabeticService: MonoalphabeticService) {}

  public async start(): Promise<void> {
    schedule.scheduleJob(validEnv.SESSION_DELETION_CRON_SCHEDULE, this.cleanExpiredSessions);
    logger.info("Session Cleanup Task: Successfully scheduled deletion of expired sessions");
  }

  cleanExpiredSessions = async (): Promise<void> => {
    logger.info("Session Cleanup Task: Running scheduled deletion of expired sessions");
    await this.monoalphabeticService.deleteExpiredSessions(logger);
  }
}

export default SessionCleanupTask;
