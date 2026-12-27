import { GraphQLError } from "graphql";
import { RELEASE_STEPS } from "../../constants/release-step";
import { releaseService, ReleaseServiceError } from "./releases.service";
import type {
  CreateReleaseInput,
  ReleaseWithStatus,
  ToggleReleaseStepInput,
  UpdateReleaseInput,
} from "./releases.type";

function toGraphQLError(error: unknown): GraphQLError {
  if (error instanceof ReleaseServiceError) {
    return new GraphQLError(error.message, {
      extensions: { code: error.code },
    });
  }

  console.error("Unexpected GraphQL error:", error);

  return new GraphQLError("Internal server error", {
    extensions: { code: "INTERNAL_SERVER_ERROR" },
  });
}

async function runResolver<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    throw toGraphQLError(error);
  }
}

export const releaseResolvers = {
  Query: {
    releases: () => runResolver(() => releaseService.getReleases()),

    release: (_parent: unknown, args: { id: string }) =>
      runResolver(() => releaseService.getReleaseById(args.id)),
  },

  Mutation: {
    createRelease: (_parent: unknown, args: CreateReleaseInput) =>
      runResolver(() => releaseService.createRelease(args)),

    updateRelease: (_parent: unknown, args: UpdateReleaseInput) =>
      runResolver(() => releaseService.updateRelease(args)),

    toggleReleaseStep: (_parent: unknown, args: ToggleReleaseStepInput) =>
      runResolver(() => releaseService.toggleReleaseStep(args)),

    deleteRelease: (_parent: unknown, args: { id: string }) =>
      runResolver(() => releaseService.deleteRelease(args.id)),
  },

  Release: {
    releaseDate: (release: ReleaseWithStatus) =>
      release.release_date.toISOString(),

    additionalInfo: (release: ReleaseWithStatus) =>
      release.additional_info ?? null,

    status: (release: ReleaseWithStatus) => release.status.toUpperCase(),

    steps: (release: ReleaseWithStatus) => {
      const completedSet = new Set(release.completed_steps);

      return RELEASE_STEPS.map((step) => ({
        id: step.id,
        label: step.label,
        description: step.description,
        completed: completedSet.has(step.id),
      }));
    },

    completedSteps: (release: ReleaseWithStatus) => release.completed_steps,

    createdAt: (release: ReleaseWithStatus) => release.created_at.toISOString(),

    updatedAt: (release: ReleaseWithStatus) => release.updated_at.toISOString(),
  },
};
