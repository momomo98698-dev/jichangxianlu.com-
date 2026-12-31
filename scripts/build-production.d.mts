export function validateReleaseApproval(
  approval: Record<string, unknown> | null,
  nowDateStr?: string
): { approved: boolean; reason: string };
