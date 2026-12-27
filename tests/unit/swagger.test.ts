import type { ApolloServer } from "@apollo/server";
import type { Express } from "express";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAppWithGraphQL } from "../../src/app";
import { RELEASE_STEPS } from "../../src/constants/release-step";

describe("Swagger / OpenAPI documentation", () => {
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

  it("serves a valid OpenAPI 3.0.3 document at GET /api-docs.json", async () => {
    const res = await request(app).get("/api-docs.json");

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("application/json");
    expect(res.body.openapi).toBe("3.0.3");
    expect(res.body.info.title).toBe("Release Checklist API");

    // Only real endpoints are documented (no fake REST routes for GraphQL)
    expect(Object.keys(res.body.paths).sort()).toEqual([
      "/graphql",
      "/health",
      "/ready",
    ]);

    expect(res.body.paths["/health"].get).toBeDefined();
    expect(res.body.paths["/ready"].get).toBeDefined();
    expect(res.body.paths["/graphql"].post).toBeDefined();

    // Schema definitions stay synced with the actual GraphQL contract
    expect(res.body.components.schemas.ReleaseStatus.enum).toEqual([
      "PLANNED",
      "ONGOING",
      "DONE",
    ]);
    expect(res.body.components.schemas.ReleaseStepId.enum).toEqual(
      RELEASE_STEPS.map((step) => step.id),
    );
    expect(res.body.components.schemas.Release.properties.additionalInfo.nullable).toBe(
      true,
    );

    const examples =
      res.body.paths["/graphql"].post.requestBody.content["application/json"]
        .examples;
    expect(Object.keys(examples).sort()).toEqual([
      "createRelease",
      "deleteRelease",
      "getRelease",
      "listReleases",
      "toggleReleaseStep",
      "updateRelease",
    ]);

    const responseExamples =
      res.body.paths["/graphql"].post.responses["200"].content[
        "application/json"
      ].examples;
    expect(responseExamples.validationError).toBeDefined();
    expect(responseExamples.notFoundError).toBeDefined();
  });

  it("serves Swagger UI HTML at GET /api-docs referencing /api-docs.json", async () => {
    const res = await request(app).get("/api-docs");

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/html");
    expect(res.text).toContain("swagger-ui");
    expect(res.text).toContain("/api-docs.json");
  });
});
