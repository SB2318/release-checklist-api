import type { ApolloServer } from "@apollo/server";
import type { Express } from "express";
import { buildASTSchema, parse, validate } from "graphql";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createAppWithGraphQL } from "../../src/app";
import { RELEASE_STEPS } from "../../src/constants/release-step";
import { checkDatabaseConnection } from "../../src/db/pool";
import { typeDefs } from "../../src/graphql/typedef";
import {
  createComplexityLimitRule,
  createDepthLimitRule,
} from "../../src/graphql/validation-rules";
import { releaseRepository } from "../../src/modules/releases/releases.repository";
import { releaseService } from "../../src/modules/releases/releases.service";
import type { ReleaseRecord } from "../../src/modules/releases/releases.type";

vi.mock("../../src/db/pool", () => ({
  checkDatabaseConnection: vi.fn(),
  closeDatabaseConnection: vi.fn(),
  pool: {
    query: vi.fn(),
    on: vi.fn(),
    connect: vi.fn(),
    end: vi.fn(),
  },
}));

vi.mock("../../src/modules/releases/releases.repository", () => ({
  releaseRepository: {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    updateAdditionalInfo: vi.fn(),
    toggleStep: vi.fn(),
    delete: vi.fn(),
  },
}));

const mockedCheckDb = vi.mocked(checkDatabaseConnection);
const mockedRepository = vi.mocked(releaseRepository);
const schema = buildASTSchema(typeDefs);
const validId = "550e8400-e29b-41d4-a716-446655440000";

function makeRecord(overrides: Partial<ReleaseRecord> = {}): ReleaseRecord {
  const now = new Date("2026-12-27T08:00:00.000Z");

  return {
    id: validId,
    name: "v1.0.0",
    release_date: new Date("2026-12-30T10:00:00.000Z"),
    additional_info: null,
    completed_steps: [],
    created_at: now,
    updated_at: now,
    ...overrides,
  };
}

describe("GraphQL validation rules", () => {
  it("allows queries within depth and complexity limits", () => {
    const document = parse(`
      query {
        releases {
          id
          name
          steps {
            id
            completed
          }
        }
      }
    `);

    const errors = validate(schema, document, [
      createDepthLimitRule(5),
      createComplexityLimitRule(100),
    ]);

    expect(errors).toHaveLength(0);
  });

  it("rejects queries exceeding the depth limit", () => {
    const document = parse(`
      query {
        releases {
          steps {
            id
          }
        }
      }
    `);

    const errors = validate(schema, document, [createDepthLimitRule(2)]);

    expect(errors).toHaveLength(1);
    expect(errors[0]?.message).toContain("maximum allowed depth");
  });

  it("rejects queries exceeding the complexity limit", () => {
    const document = parse(`
      query {
        releases {
          id
          name
          releaseDate
          additionalInfo
          status
          completedSteps
          steps {
            id
            label
            description
            completed
          }
        }
      }
    `);

    const errors = validate(schema, document, [createComplexityLimitRule(15)]);

    expect(errors).toHaveLength(1);
    expect(errors[0]?.message).toContain("maximum allowed complexity");
  });
});

describe("Readiness endpoint and concurrency", () => {
  let app: Express;
  let apolloServer: ApolloServer;

  beforeAll(async () => {
    const server = await createAppWithGraphQL();
    app = server.app;
    apolloServer = server.apolloServer;
  });

  afterAll(async () => {
    await apolloServer.stop();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 200 on GET /ready when database is reachable", async () => {
    mockedCheckDb.mockResolvedValue(undefined);

    const res = await request(app).get("/ready");

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ready");
    expect(res.body.database).toBe("connected");
  });

  it("returns 503 on GET /ready without leaking error details when database fails", async () => {
    mockedCheckDb.mockRejectedValue(new Error("password authentication failed for user secret"));

    const res = await request(app).get("/ready");

    expect(res.status).toBe(503);
    expect(res.body.status).toBe("not_ready");
    expect(res.body.database).toBe("disconnected");
    expect(JSON.stringify(res.body)).not.toContain("secret");
  });

  it("handles concurrent toggleReleaseStep calls cleanly", async () => {
    const stepA = RELEASE_STEPS[0]!.id;
    const stepB = RELEASE_STEPS[1]!.id;

    mockedRepository.toggleStep
      .mockResolvedValueOnce(makeRecord({ completed_steps: [stepA] }))
      .mockResolvedValueOnce(makeRecord({ completed_steps: [stepA, stepB] }));

    const [resA, resB] = await Promise.all([
      releaseService.toggleReleaseStep({ releaseId: validId, stepId: stepA }),
      releaseService.toggleReleaseStep({ releaseId: validId, stepId: stepB }),
    ]);

    expect(mockedRepository.toggleStep).toHaveBeenCalledTimes(2);
    expect(resA.status).toBe("ongoing");
    expect(resB.status).toBe("ongoing");
    expect(resB.completed_steps).toEqual([stepA, stepB]);
  });
});
