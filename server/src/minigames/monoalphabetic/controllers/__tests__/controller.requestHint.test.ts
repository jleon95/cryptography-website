import type { Request, Response } from "express";
import { beforeEach, describe, expect, it } from "vitest";
import { ValidationError } from "../../../../core/errors/errors.js";
import type { HintResponse } from "../../dtos/request-hint.dto.js";
import { setupControllerTest } from "./setup.js";

describe("MonoalphabeticController - requestHint", () => {
  const { controller, mockService, mockRequest, mockResponse, mockNext, setup } =
    setupControllerTest();

  beforeEach(() => {
    setup();
  });

  it("should successfully generate a hint", async () => {
    const requestBody = {
      sessionData: {
        sessionId: "550e8400-e29b-41d4-a716-446655440000",
      },
      requestedLetter: "E",
    };

    const hintResponse: HintResponse = {
      correctLetter: "T",
      sessionData: {
        expirationDate: new Date(Date.now() + 3600000),
      },
    };

    mockRequest.body = requestBody;
    mockService.generateHint.mockResolvedValue(hintResponse);

    await controller.requestHint(
      mockRequest as unknown as Request,
      mockResponse as unknown as Response,
      mockNext,
    );

    expect(mockService.generateHint).toHaveBeenCalledWith(
      "550e8400-e29b-41d4-a716-446655440000",
      "E",
      mockRequest.log,
    );
    expect(mockResponse.json).toHaveBeenCalledWith(hintResponse);
    expect(mockNext).not.toHaveBeenCalled();
  });

  const invalidPayloads = [
    {},
    { requestedLetter: "" },
    { sessionData: {} },
    { requestedLetter: "", sessionData: { sessionId: "" } },
    { requestedLetter: "", sessionData: { sessionId: "550e8400-e29b-41d4-a716-446655440000" } },
    { requestedLetter: "A", sessionData: {} },
    { requestedLetter: "A", sessionData: { sessionId: "" } },
    { requestedLetter: "AB", sessionData: { sessionId: "550e8400-e29b-41d4-a716-446655440000" } },
  ];

  it.for(
    invalidPayloads,
  )("should raise a validation error for invalid payload: %o", async (invalidPayload) => {
    mockNext.mockClear(); // Specifically to clear the mock's call history inside the it.for() and avoid cascading test success
    mockRequest.body = invalidPayload;

    await controller.requestHint(
      mockRequest as unknown as Request,
      mockResponse as unknown as Response,
      mockNext,
    );

    expect(mockNext).toHaveBeenCalledWith(expect.any(ValidationError));
    expect(mockRequest.log?.error).toHaveBeenCalled();
  });

  it("should handle unexpected errors when requesting hint", async () => {
    const unexpectedError = new Error("Session not found");
    mockRequest.body = {
      sessionData: { sessionId: "550e8400-e29b-41d4-a716-446655440001" },
      requestedLetter: "A",
    };
    mockService.generateHint.mockRejectedValue(unexpectedError);

    await controller.requestHint(
      mockRequest as unknown as Request,
      mockResponse as unknown as Response,
      mockNext,
    );

    expect(mockNext).toHaveBeenCalledWith(unexpectedError);
    expect(mockRequest.log?.error).toHaveBeenCalledWith(
      "Controller: Unexpected error when requesting hint in monoalphabetic session.",
    );
  });
});
