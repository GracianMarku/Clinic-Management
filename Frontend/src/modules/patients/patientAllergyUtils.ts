export const allergySeverities = ["Mild", "Moderate", "Severe"] as const;

export function allergySeverity(value: string | null | undefined) {
  const normalized = value?.trim().toLowerCase();
  return allergySeverities.find((severity) => severity.toLowerCase() === normalized);
}
