import http from "k6/http";
import { check, sleep } from "k6";
import { Rate, Trend } from "k6/metrics";

const API_URL = (__ENV.API_URL || "http://localhost:4000").replace(/\/+$/, "");
const GRAPHQL_URL = `${API_URL}/graphql`;
const TARGET_VUS = Number(__ENV.VUS || 10);
const DURATION = __ENV.DURATION || "30s";
const STEP_IDS = [
  "code-review",
  "automated-tests",
  "staging-deployment",
  "quality-assurance",
  "security-review",
  "database-migration",
  "backup-verification",
  "production-deployment",
  "monitoring",
];

const graphqlErrorRate = new Rate("graphql_error_rate");
const opDuration = new Trend("graphql_operation_duration", true);

export const options = {
  scenarios: {
    release_workload: {
      executor: "constant-vus",
      vus: TARGET_VUS,
      duration: DURATION,
    },
  },
  thresholds: {
    http_req_failed: ["rate<0.01"],
    graphql_error_rate: ["rate<0.01"],
    http_req_duration: ["p(90)<300", "p(95)<500"],
  },
};

function graphqlRequest(query, variables = {}, operationName = "op") {
  const res = http.post(
    GRAPHQL_URL,
    JSON.stringify({ query, variables }),
    {
      headers: { "Content-Type": "application/json" },
      tags: { operation: operationName },
    },
  );

  opDuration.add(res.timings.duration, { operation: operationName });

  let body = null;
  try {
    body = res.json();
  } catch {
    body = null;
  }

  const hasGraphQLErrors = Boolean(body && Array.isArray(body.errors) && body.errors.length > 0);
  graphqlErrorRate.add(hasGraphQLErrors);

  const ok = check(res, {
    [`${operationName}: HTTP 200`]: (r) => r.status === 200,
    [`${operationName}: no GraphQL errors`]: () => !hasGraphQLErrors,
    [`${operationName}: has data`]: () => Boolean(body && body.data),
  });

  return { ok, res, body };
}

const LIST_RELEASES_QUERY = `
  query Releases {
    releases {
      id
      name
      releaseDate
      status
      completedSteps
    }
  }
`;

const GET_RELEASE_QUERY = `
  query Release($id: ID!) {
    release(id: $id) {
      id
      name
      additionalInfo
      status
      steps {
        id
        label
        completed
      }
    }
  }
`;

const CREATE_RELEASE_MUTATION = `
  mutation CreateRelease($name: String!, $releaseDate: String!, $additionalInfo: String) {
    createRelease(name: $name, releaseDate: $releaseDate, additionalInfo: $additionalInfo) {
      id
      name
      status
    }
  }
`;

const TOGGLE_STEP_MUTATION = `
  mutation ToggleReleaseStep($releaseId: ID!, $stepId: ID!) {
    toggleReleaseStep(releaseId: $releaseId, stepId: $stepId) {
      id
      status
      completedSteps
    }
  }
`;

const UPDATE_RELEASE_MUTATION = `
  mutation UpdateRelease($id: ID!, $additionalInfo: String) {
    updateRelease(id: $id, additionalInfo: $additionalInfo) {
      id
      additionalInfo
    }
  }
`;

const DELETE_RELEASE_MUTATION = `
  mutation DeleteRelease($id: ID!) {
    deleteRelease(id: $id)
  }
`;

export function setup() {
  const res = http.get(`${API_URL}/health`);
  check(res, { "setup: /health is 200": (r) => r.status === 200 });
}

export default function () {
  const uniqueSuffix = `${__VU}-${__ITER}-${Date.now()}`;
  let createdId = null;

  try {
    // 1. Fetch all releases (read)
    graphqlRequest(LIST_RELEASES_QUERY, {}, "listReleases");

    // 2. Create a unique release (write)
    const createRes = graphqlRequest(
      CREATE_RELEASE_MUTATION,
      {
        name: `k6-release-${uniqueSuffix}`,
        releaseDate: new Date(Date.now() + 86_400_000).toISOString(),
        additionalInfo: `Initial load test release ${uniqueSuffix}`,
      },
      "createRelease",
    );

    createdId = createRes.body?.data?.createRelease?.id || null;
    if (!createdId) {
      sleep(0.2);
      return;
    }

    // 3. Fetch single release (read)
    graphqlRequest(GET_RELEASE_QUERY, { id: createdId }, "getRelease");

    // 4. Toggle a checklist step on (write)
    const stepId = STEP_IDS[(__VU + __ITER) % STEP_IDS.length];
    graphqlRequest(
      TOGGLE_STEP_MUTATION,
      { releaseId: createdId, stepId },
      "toggleReleaseStep",
    );

    // 5. Update additional info (write)
    graphqlRequest(
      UPDATE_RELEASE_MUTATION,
      {
        id: createdId,
        additionalInfo: `Updated by VU ${__VU} iteration ${__ITER}`,
      },
      "updateRelease",
    );

    // 6. Toggle the step off (write)
    graphqlRequest(
      TOGGLE_STEP_MUTATION,
      { releaseId: createdId, stepId },
      "toggleReleaseStepOff",
    );
  } finally {
    // 7. Always clean up test-created release
    if (createdId) {
      graphqlRequest(
        DELETE_RELEASE_MUTATION,
        { id: createdId },
        "deleteRelease",
      );
    }
  }

  sleep(0.2);
}
