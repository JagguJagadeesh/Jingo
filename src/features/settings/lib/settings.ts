// Settings helpers - will be populated in Task 7
export function validateAiConfig(config: unknown): boolean {
  return config !== null && typeof config === "object";
}
