export const RELEASE_STEPS = [
  {
    id: "code-review",
    label: "Code Review",
    description: "Review and approve all code changes."
  },
  {
    id: "automated-tests",
    label: "Automated Tests",
    description: "Ensure automated tests pass successfully."
  },
  {
    id: "staging-deployment",
    label: "Staging Deployment",
    description: "Deploy the release to the staging environment."
  },
  {
    id: "quality-assurance",
    label: "Quality Assurance",
    description: "Complete functional and regression testing."
  },
  {
    id: "security-review",
    label: "Security Review",
    description: "Verify security checks and vulnerabilities."
  },
  {
    id: "database-migration",
    label: "Database Migration",
    description: "Verify database migrations are ready."
  },
  {
    id: "backup-verification",
    label: "Backup Verification",
    description: "Confirm backups are available and recoverable."
  },
  {
    id: "production-deployment",
    label: "Production Deployment",
    description: "Deploy the release to production."
  },
  {
    id: "monitoring",
    label: "Post-release Monitoring",
    description: "Monitor application health after deployment."
  }
] as const;

export type ReleaseStepId = (typeof RELEASE_STEPS)[number]["id"];