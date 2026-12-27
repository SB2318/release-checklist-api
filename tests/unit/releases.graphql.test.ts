import type { ApolloServer } from "@apollo/server";
import type { Express } from "express";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createAppWithGraphQL } from "../../src/app";
import { RELEASE_STEPS } from "../../src/constants/release-step";
import { releaseRepository } from "../../src/modules/releases/releases.repository";
import type { ReleaseRecord } from "../../src/modules/releases/releases.type";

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

const mockedRepository = vi.mocked(releaseRepository);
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

describe("GraphQL API", () => {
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

  it("keeps GET /health returning HTTP 200", async () => {
    const res = await request(app).get("/health");

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  it("queries releases and resolves checklist steps and uppercase status", async () => {
    const firstStepId = RELEASE_STEPS[0]!.id;
    mockedRepository.findAll.mockResolvedValue([
      makeRecord({ completed_steps: [firstStepId] }),
    ]);

    const res = await request(app)
      .post("/graphql")
      .send({
        query: `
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
              createdAt
              updatedAt
            }
          }
        `,
      });

    expect(res.status).toBe(200);
    expect(res.body.errors).toBeUndefined();
    const release = res.body.data.releases[0];
    expect(release.status).toBe("ONGOING");
    expect(release.additionalInfo).toBeNull();
    expect(release.steps).toHaveLength(RELEASE_STEPS.length);
    expect(release.steps[0].completed).toBe(true);
    expect(release.steps[1].completed).toBe(false);
    expect(release.releaseDate).toBe("2026-12-30T10:00:00.000Z");
  });

  it("creates, updates, toggles a step, and deletes a release", async () => {
    const stepId = RELEASE_STEPS[0]!.id;
    mockedRepository.create.mockResolvedValue(makeRecord());
    mockedRepository.updateAdditionalInfo.mockResolvedValue(
      makeRecord({ additional_info: "Release notes" }),
    );
    mockedRepository.toggleStep.mockResolvedValue(
      makeRecord({ completed_steps: [stepId] }),
    );
    mockedRepository.delete.mockResolvedValue(true);

    const createRes = await request(app)
      .post("/graphql")
      .send({
        query: `
          mutation ($name: String!, $releaseDate: String!) {
            createRelease(name: $name, releaseDate: $releaseDate) {
              id
              status
            }
          }
        `,
        variables: { name: "v1.0.0", releaseDate: "2026-12-30T10:00:00.000Z" },
      });
    expect(createRes.body.data.createRelease.status).toBe("PLANNED");

    const updateRes = await request(app)
      .post("/graphql")
      .send({
        query: `
          mutation ($id: ID!, $additionalInfo: String) {
            updateRelease(id: $id, additionalInfo: $additionalInfo) {
              additionalInfo
            }
          }
        `,
        variables: { id: validId, additionalInfo: "Release notes" },
      });
    expect(updateRes.body.data.updateRelease.additionalInfo).toBe(
      "Release notes",
    );

    const toggleRes = await request(app)
      .post("/graphql")
      .send({
        query: `
          mutation ($releaseId: ID!, $stepId: ID!) {
            toggleReleaseStep(releaseId: $releaseId, stepId: $stepId) {
              status
              completedSteps
            }
          }
        `,
        variables: { releaseId: validId, stepId },
      });
    expect(toggleRes.body.data.toggleReleaseStep.status).toBe("ONGOING");
    expect(toggleRes.body.data.toggleReleaseStep.completedSteps).toEqual([
      stepId,
    ]);

    const deleteRes = await request(app)
      .post("/graphql")
      .send({
        query: `
          mutation ($id: ID!) {
            deleteRelease(id: $id)
          }
        `,
        variables: { id: validId },
      });
    expect(deleteRes.body.data.deleteRelease).toBe(true);
  });

  it("masks unexpected database errors without leaking internal details", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mockedRepository.findAll.mockRejectedValue(
      new Error('relation "secret_table" does not exist'),
    );

    const res = await request(app)
      .post("/graphql")
      .send({ query: "{ releases { id } }" });

    consoleSpy.mockRestore();

    expect(res.body.errors[0].message).toBe("Internal server error");
    expect(res.body.errors[0].extensions.code).toBe("INTERNAL_SERVER_ERROR");
  });

  it("returns BAD_USER_INPUT for invalid UUID and unknown step ID", async () => {
    const invalidIdRes = await request(app)
      .post("/graphql")
      .send({ query: '{ release(id: "not-a-uuid") { id } }' });

    expect(invalidIdRes.body.errors[0].extensions.code).toBe("BAD_USER_INPUT");

    const invalidStepRes = await request(app)
      .post("/graphql")
      .send({
        query: `mutation { toggleReleaseStep(releaseId: "${validId}", stepId: "bad-step") { id } }`,
      });

    expect(invalidStepRes.body.errors[0].extensions.code).toBe(
      "BAD_USER_INPUT",
    );
  });
});
