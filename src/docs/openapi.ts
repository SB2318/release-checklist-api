import { RELEASE_STEPS } from "../constants/release-step";

const stepIds = RELEASE_STEPS.map((step) => step.id);

export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "Release Checklist API",
    version: "1.0.0",
    description: [
      "GraphQL backend for managing software releases and tracking completion of the nine predefined release checklist steps.",
      "",
      "Release status is always calculated dynamically from completed steps (never stored in PostgreSQL):",
      "- `PLANNED`: zero completed steps",
      "- `ONGOING`: at least one, fewer than all nine steps completed",
      "- `DONE`: all nine steps completed",
      "",
      "### GraphQL Operations (`POST /graphql`)",
      "**Queries:** `releases`, `release(id: ID!)`",
      "",
      "**Mutations:** `createRelease(name: String!, releaseDate: String!, additionalInfo: String)`, `updateRelease(id: ID!, additionalInfo: String)`, `toggleReleaseStep(releaseId: ID!, stepId: ID!)`, `deleteRelease(id: ID!)`",
    ].join("\n"),
  },
  servers: [
    {
      url: "/",
      description: "Current server",
    },
    {
      url: "https://YOUR-DOMAIN",
      description: "Production (AWS Lightsail)",
    },
  ],
  tags: [
    { name: "Operations", description: "Health and readiness endpoints" },
    { name: "GraphQL", description: "Release checklist GraphQL API" },
  ],
  paths: {
    "/health": {
      get: {
        tags: ["Operations"],
        summary: "Liveness check",
        description:
          "Confirms the HTTP server is running without querying PostgreSQL.",
        responses: {
          "200": {
            description: "API process is alive",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/HealthResponse" },
                example: {
                  status: "ok",
                  service: "release-checklist-api",
                  timestamp: "2026-12-27T09:00:00.000Z",
                },
              },
            },
          },
        },
      },
    },
    "/ready": {
      get: {
        tags: ["Operations"],
        summary: "Readiness check",
        description:
          "Verifies PostgreSQL connectivity using `SELECT 1` before routing traffic.",
        responses: {
          "200": {
            description: "API and database are ready",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ReadinessResponse" },
                example: {
                  status: "ready",
                  service: "release-checklist-api",
                  database: "connected",
                  timestamp: "2026-12-27T09:00:00.000Z",
                },
              },
            },
          },
          "503": {
            description: "Database is unreachable",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ReadinessResponse" },
                example: {
                  status: "not_ready",
                  service: "release-checklist-api",
                  database: "disconnected",
                  timestamp: "2026-12-27T09:00:00.000Z",
                },
              },
            },
          },
        },
      },
    },
    "/graphql": {
      post: {
        tags: ["GraphQL"],
        summary: "Execute a GraphQL query or mutation",
        description: [
          "Single endpoint exposing all Release Checklist queries and mutations.",
          "",
          "Predefined `stepId` values: " + stepIds.map((id) => `\`${id}\``).join(", "),
        ].join("\n"),
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/GraphQLRequest" },
              examples: {
                listReleases: {
                  summary: "Query: releases",
                  value: {
                    query:
                      "query Releases { releases { id name releaseDate additionalInfo status completedSteps steps { id label description completed } createdAt updatedAt } }",
                  },
                },
                getRelease: {
                  summary: "Query: release(id)",
                  value: {
                    query:
                      "query Release($id: ID!) { release(id: $id) { id name releaseDate additionalInfo status steps { id label completed } } }",
                    variables: { id: "550e8400-e29b-41d4-a716-446655440000" },
                  },
                },
                createRelease: {
                  summary: "Mutation: createRelease",
                  value: {
                    query:
                      "mutation CreateRelease($name: String!, $releaseDate: String!, $additionalInfo: String) { createRelease(name: $name, releaseDate: $releaseDate, additionalInfo: $additionalInfo) { id name releaseDate additionalInfo status completedSteps } }",
                    variables: {
                      name: "v1.0.0",
                      releaseDate: "2026-12-31T12:00:00.000Z",
                      additionalInfo: "Initial production release",
                    },
                  },
                },
                updateRelease: {
                  summary: "Mutation: updateRelease",
                  value: {
                    query:
                      "mutation UpdateRelease($id: ID!, $additionalInfo: String) { updateRelease(id: $id, additionalInfo: $additionalInfo) { id additionalInfo updatedAt } }",
                    variables: {
                      id: "550e8400-e29b-41d4-a716-446655440000",
                      additionalInfo: "Updated rollout notes",
                    },
                  },
                },
                toggleReleaseStep: {
                  summary: "Mutation: toggleReleaseStep",
                  value: {
                    query:
                      "mutation ToggleReleaseStep($releaseId: ID!, $stepId: ID!) { toggleReleaseStep(releaseId: $releaseId, stepId: $stepId) { id status completedSteps updatedAt } }",
                    variables: {
                      releaseId: "550e8400-e29b-41d4-a716-446655440000",
                      stepId: "code-review",
                    },
                  },
                },
                deleteRelease: {
                  summary: "Mutation: deleteRelease",
                  value: {
                    query:
                      "mutation DeleteRelease($id: ID!) { deleteRelease(id: $id) }",
                    variables: { id: "550e8400-e29b-41d4-a716-446655440000" },
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description:
              "GraphQL execution response (may include `errors` for validation, `NOT_FOUND`, or internal errors).",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/GraphQLResponse" },
                examples: {
                  success: {
                    summary: "Successful query response",
                    value: {
                      data: {
                        releases: [
                          {
                            id: "550e8400-e29b-41d4-a716-446655440000",
                            name: "v1.0.0",
                            releaseDate: "2026-12-31T12:00:00.000Z",
                            additionalInfo: "Initial production release",
                            status: "ONGOING",
                            completedSteps: ["code-review"],
                            steps: [
                              {
                                id: "code-review",
                                label: "Code Review",
                                description:
                                  "Review and approve all code changes.",
                                completed: true,
                              },
                            ],
                            createdAt: "2026-12-27T09:00:00.000Z",
                            updatedAt: "2026-12-27T09:05:00.000Z",
                          },
                        ],
                      },
                    },
                  },
                  validationError: {
                    summary: "Validation error (BAD_USER_INPUT)",
                    value: {
                      data: null,
                      errors: [
                        {
                          message: "Invalid release ID",
                          extensions: { code: "BAD_USER_INPUT" },
                        },
                      ],
                    },
                  },
                  notFoundError: {
                    summary: "Missing release (NOT_FOUND)",
                    value: {
                      data: null,
                      errors: [
                        {
                          message: "Release not found",
                          extensions: { code: "NOT_FOUND" },
                        },
                      ],
                    },
                  },
                },
              },
            },
          },
          "400": {
            description: "Malformed JSON or invalid GraphQL request payload",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/GraphQLResponse" },
              },
            },
          },
          "413": {
            description: "Request body exceeds configured REQUEST_BODY_LIMIT",
          },
        },
      },
    },
  },
  components: {
    schemas: {
      HealthResponse: {
        type: "object",
        required: ["status", "service", "timestamp"],
        properties: {
          status: { type: "string", enum: ["ok"] },
          service: { type: "string", example: "release-checklist-api" },
          timestamp: { type: "string", format: "date-time" },
        },
      },
      ReadinessResponse: {
        type: "object",
        required: ["status", "service", "database", "timestamp"],
        properties: {
          status: { type: "string", enum: ["ready", "not_ready"] },
          service: { type: "string", example: "release-checklist-api" },
          database: { type: "string", enum: ["connected", "disconnected"] },
          timestamp: { type: "string", format: "date-time" },
        },
      },
      ReleaseStatus: {
        type: "string",
        enum: ["PLANNED", "ONGOING", "DONE"],
      },
      ReleaseStepId: {
        type: "string",
        enum: stepIds,
      },
      ReleaseStep: {
        type: "object",
        required: ["id", "label", "description", "completed"],
        properties: {
          id: { $ref: "#/components/schemas/ReleaseStepId" },
          label: { type: "string" },
          description: { type: "string" },
          completed: { type: "boolean" },
        },
      },
      Release: {
        type: "object",
        required: [
          "id",
          "name",
          "releaseDate",
          "additionalInfo",
          "status",
          "steps",
          "completedSteps",
          "createdAt",
          "updatedAt",
        ],
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string", minLength: 1, maxLength: 255 },
          releaseDate: { type: "string", format: "date-time" },
          additionalInfo: { type: "string", nullable: true },
          status: { $ref: "#/components/schemas/ReleaseStatus" },
          steps: {
            type: "array",
            items: { $ref: "#/components/schemas/ReleaseStep" },
            minItems: RELEASE_STEPS.length,
            maxItems: RELEASE_STEPS.length,
          },
          completedSteps: {
            type: "array",
            items: { $ref: "#/components/schemas/ReleaseStepId" },
          },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      GraphQLRequest: {
        type: "object",
        required: ["query"],
        properties: {
          query: { type: "string" },
          variables: { type: "object", additionalProperties: true },
          operationName: { type: "string", nullable: true },
        },
      },
      GraphQLError: {
        type: "object",
        required: ["message"],
        properties: {
          message: { type: "string" },
          locations: {
            type: "array",
            items: {
              type: "object",
              properties: {
                line: { type: "integer" },
                column: { type: "integer" },
              },
            },
          },
          path: {
            type: "array",
            items: { oneOf: [{ type: "string" }, { type: "integer" }] },
          },
          extensions: {
            type: "object",
            properties: {
              code: {
                type: "string",
                enum: ["BAD_USER_INPUT", "NOT_FOUND", "INTERNAL_SERVER_ERROR"],
              },
            },
          },
        },
      },
      GraphQLResponse: {
        type: "object",
        properties: {
          data: { type: "object", nullable: true, additionalProperties: true },
          errors: {
            type: "array",
            items: { $ref: "#/components/schemas/GraphQLError" },
          },
        },
      },
    },
  },
} as const;

export const swaggerUiHtml = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Release Checklist API — Swagger UI</title>
    <link
      rel="stylesheet"
      href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css"
    />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>
      window.onload = function () {
        window.ui = SwaggerUIBundle({
          url: "/api-docs.json",
          dom_id: "#swagger-ui",
          deepLinking: true,
          persistAuthorization: false,
        });
      };
    </script>
  </body>
</html>`;
