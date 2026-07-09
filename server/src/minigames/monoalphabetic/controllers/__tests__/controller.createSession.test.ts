import type { Request, Response } from "express";
import { beforeEach, describe, expect, it } from "vitest";
import { ValidationError } from "../../../../core/errors/errors.js";
import type { NewTextRequest, NewTextResponse } from "../../dtos/request-new-text.dto.js";
import { setupControllerTest } from "./setup.js";

describe("MonoalphabeticController - createSession", () => {
  const { controller, mockService, mockRequest, mockResponse, mockNext, setup } =
    setupControllerTest();

  beforeEach(() => {
    setup();
  });

  it("should create a new game session when the payload is valid (happy path)", async () => {
    const requestBody: NewTextRequest = {
      difficultyOptions: {
        keepSpaces: true,
        keepPunctuation: false,
      },
    };

    const sessionResponse: NewTextResponse = {
      encryptedText: "URYYB JBEYQ",
      sessionData: {
        sessionId: "d149e4e1-971a-48e9-bc18-6ffec9c2c803",
        expirationDate: new Date(Date.now() + 3600000),
      },
    };

    mockRequest.body = requestBody;
    mockService.startNewSession.mockResolvedValue(sessionResponse);

    await controller.createSession(
      mockRequest as unknown as Request,
      mockResponse as unknown as Response,
      mockNext,
    );

    expect(mockService.startNewSession).toHaveBeenCalledWith(true, false, mockRequest.log);
    expect(mockResponse.json).toHaveBeenCalledWith(sessionResponse);
    expect(mockNext).not.toHaveBeenCalled();
  });

  const invalidPayloads = [
    {},
    { difficultyOptions: {} },
    { difficultyOptions: { keepSpaces: true } },
    { difficultyOptions: { keepPunctuation: true } },
    { difficultyOptions: { keepSpaces: 6, keepPunctuation: 7 } },
  ];

  it.for(
    invalidPayloads,
  )("should raise a validation error for invalid payload: %o", async (invalidPayload) => {
    mockNext.mockClear(); // Specifically to clear the mock's call history inside the it.for() and avoid cascading test success
    mockRequest.body = invalidPayload;

    await controller.createSession(
      mockRequest as unknown as Request,
      mockResponse as unknown as Response,
      mockNext,
    );

    expect(mockNext).toHaveBeenCalledWith(expect.any(ValidationError));
    expect(mockRequest.log?.error).toHaveBeenCalled();
  });

  it("should handle unexpected errors when creating session", async () => {
    const unexpectedError = new Error("Unexpected error, e.g., database error");
    mockRequest.body = {
      difficultyOptions: { keepSpaces: true, keepPunctuation: false },
    };
    mockService.startNewSession.mockRejectedValue(unexpectedError);

    await controller.createSession(
      mockRequest as unknown as Request,
      mockResponse as unknown as Response,
      mockNext,
    );

    expect(mockNext).toHaveBeenCalledWith(unexpectedError);
    expect(mockRequest.log?.error).toHaveBeenCalled();
  });
});
