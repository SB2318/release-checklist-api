import {
  GraphQLError,
  Kind,
  type FieldNode,
  type FragmentDefinitionNode,
  type SelectionSetNode,
  type ValidationContext,
  type ValidationRule,
} from "graphql";

const LIST_FIELD_WEIGHTS: Record<string, number> = {
  releases: 10,
  steps: 9,
  completedSteps: 9,
};

function collectFragments(context: ValidationContext): Map<string, FragmentDefinitionNode> {
  const fragments = new Map<string, FragmentDefinitionNode>();

  for (const definition of context.getDocument().definitions) {
    if (definition.kind === Kind.FRAGMENT_DEFINITION) {
      fragments.set(definition.name.value, definition);
    }
  }

  return fragments;
}

function getSelectionDepth(
  selectionSet: SelectionSetNode,
  fragments: Map<string, FragmentDefinitionNode>,
  visitedFragments: Set<string>,
  currentDepth: number,
): number {
  let maxDepth = currentDepth;

  for (const selection of selectionSet.selections) {
    if (selection.kind === Kind.FIELD) {
      if (selection.selectionSet) {
        const depth = getSelectionDepth(
          selection.selectionSet,
          fragments,
          visitedFragments,
          currentDepth + 1,
        );
        if (depth > maxDepth) {
          maxDepth = depth;
        }
      }
    } else if (selection.kind === Kind.INLINE_FRAGMENT) {
      const depth = getSelectionDepth(
        selection.selectionSet,
        fragments,
        visitedFragments,
        currentDepth,
      );
      if (depth > maxDepth) {
        maxDepth = depth;
      }
    } else if (selection.kind === Kind.FRAGMENT_SPREAD) {
      const fragmentName = selection.name.value;
      if (visitedFragments.has(fragmentName)) {
        continue;
      }

      const fragment = fragments.get(fragmentName);
      if (!fragment) {
        continue;
      }

      visitedFragments.add(fragmentName);
      const depth = getSelectionDepth(
        fragment.selectionSet,
        fragments,
        visitedFragments,
        currentDepth,
      );
      visitedFragments.delete(fragmentName);

      if (depth > maxDepth) {
        maxDepth = depth;
      }
    }
  }

  return maxDepth;
}

function getSelectionComplexity(
  selectionSet: SelectionSetNode,
  fragments: Map<string, FragmentDefinitionNode>,
  visitedFragments: Set<string>,
): number {
  let cost = 0;

  for (const selection of selectionSet.selections) {
    if (selection.kind === Kind.FIELD) {
      const fieldCost = getFieldComplexity(selection, fragments, visitedFragments);
      cost += fieldCost;
    } else if (selection.kind === Kind.INLINE_FRAGMENT) {
      cost += getSelectionComplexity(
        selection.selectionSet,
        fragments,
        visitedFragments,
      );
    } else if (selection.kind === Kind.FRAGMENT_SPREAD) {
      const fragmentName = selection.name.value;
      if (visitedFragments.has(fragmentName)) {
        continue;
      }

      const fragment = fragments.get(fragmentName);
      if (!fragment) {
        continue;
      }

      visitedFragments.add(fragmentName);
      cost += getSelectionComplexity(
        fragment.selectionSet,
        fragments,
        visitedFragments,
      );
      visitedFragments.delete(fragmentName);
    }
  }

  return cost;
}

function getFieldComplexity(
  field: FieldNode,
  fragments: Map<string, FragmentDefinitionNode>,
  visitedFragments: Set<string>,
): number {
  const fieldName = field.name.value;
  const multiplier = LIST_FIELD_WEIGHTS[fieldName] ?? 1;

  if (!field.selectionSet) {
    return multiplier;
  }

  const childCost = getSelectionComplexity(
    field.selectionSet,
    fragments,
    visitedFragments,
  );

  return 1 + childCost * (LIST_FIELD_WEIGHTS[fieldName] ? Math.min(multiplier, 2) : 1);
}

export function createDepthLimitRule(maxDepth: number): ValidationRule {
  return (context) => {
    const fragments = collectFragments(context);

    return {
      OperationDefinition(node) {
        const depth = getSelectionDepth(
          node.selectionSet,
          fragments,
          new Set(),
          1,
        );

        if (depth > maxDepth) {
          context.reportError(
            new GraphQLError(
              `Query exceeds maximum allowed depth of ${maxDepth} (got ${depth}).`,
              {
                nodes: node,
                extensions: { code: "BAD_USER_INPUT" },
              },
            ),
          );
        }
      },
    };
  };
}

export function createComplexityLimitRule(maxComplexity: number): ValidationRule {
  return (context) => {
    const fragments = collectFragments(context);

    return {
      OperationDefinition(node) {
        const complexity = getSelectionComplexity(
          node.selectionSet,
          fragments,
          new Set(),
        );

        if (complexity > maxComplexity) {
          context.reportError(
            new GraphQLError(
              `Query exceeds maximum allowed complexity of ${maxComplexity} (got ${complexity}).`,
              {
                nodes: node,
                extensions: { code: "BAD_USER_INPUT" },
              },
            ),
          );
        }
      },
    };
  };
}
