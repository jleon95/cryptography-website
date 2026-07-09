import type { Mock } from "vitest";
import { vi } from "vitest";
import type { MonoalphabeticService } from "../../services/monoalphabetic.service.js";
import { MonoalphabeticController } from "../monoalphabetic.controller.js";

export type MockMonoalphabeticService = {
  [K in keyof MonoalphabeticService]: Mock;
};

/**
 * Exported like this to ensure each test suite receives isolated mocks. 
 * This prevents test pollution where one test's mock state could affect another test, and allows
 * tests to call setup() in beforeEach() to reset mocks between tests.
 */
export const setupControllerTest = () => {
  const createMocks = () => {
    const mockService = {
      startNewSession: vi.fn(),
      generateHint: vi.fn(),
      validateMapping: vi.fn(),
      updateTextWithDifficultyOptions: vi.fn(),
      revealText: vi.fn(),
    } as unknown as MockMonoalphabeticService;

    const mockResponse = {
      json: vi.fn().mockReturnThis(),
    };

    const mockRequest = {
      body: {},
      log: {
        info: vi.fn(),
        error: vi.fn(),
      },
    };

    const mockNext = vi.fn();

    const controller = new MonoalphabeticController(
      mockService as unknown as MonoalphabeticService,
    );

    return {
      controller,
      mockService,
      mockRequest,
      mockResponse,
      mockNext,
    };
  };

  // Initialize mocks immediately so getters always have something to return
  let mocks = createMocks();

  // Reset mocks between tests by calling this in beforeEach()
  const setup = () => {
    mocks = createMocks();
  };

  return {
    get controller() {
      return mocks.controller;
    },
    get mockService() {
      return mocks.mockService;
    },
    get mockRequest() {
      return mocks.mockRequest;
    },
    get mockResponse() {
      return mocks.mockResponse;
    },
    get mockNext() {
      return mocks.mockNext;
    },
    setup,
  };
};
