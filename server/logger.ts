import { type Bindings, pino } from "pino";
import { pinoHttp } from "pino-http";
import { env as validEnv } from "./src/env.js";

const logger = pino({
  level: validEnv.PINO_LOG_LEVEL || "info",
  formatters: {
    level: (label: string) => {
      return { level: label.toUpperCase() };
    },
    bindings: (_bindings: Bindings) => {
      return {};
    },
  },
  timestamp: pino.stdTimeFunctions.isoTime,
  base: null,
});

const requestLoggingEnabled = validEnv.PINO_HTTP_REQUEST_LOGGING !== "disabled";

const httpLogger = pinoHttp({
  level: validEnv.PINO_LOG_LEVEL || "info",
  autoLogging: requestLoggingEnabled,
  formatters: {
    level: (label: string) => {
      return { level: label.toUpperCase() };
    },
    bindings: (_bindings: Bindings) => {
      return {};
    },
  },
  serializers: {
    req: requestLoggingEnabled
      ? (req) => {
          const allowedHeaders = {
            host: req.headers.host,
            "content-type": req.headers["content-type"],
          };
          return {
            method: req.method,
            url: req.url,
            headers: allowedHeaders,
          };
        }
      : () => undefined,
  },
  timestamp: pino.stdTimeFunctions.isoTime,
  base: null,
});

export { httpLogger };
export default logger;
