function isProductionRuntime(): boolean {
  return (
    process.env.NODE_ENV === "production" ||
    process.env.VERCEL_ENV === "production"
  );
}

/** Demo mode is allowed only outside production runtimes. */
export function isDemoModeEnabled(): boolean {
  if (isProductionRuntime()) {
    return false;
  }
  return process.env.DEMO_MODE === "true";
}

export function isLeadsStorageConfigured(): boolean {
  return process.env.LEADS_STORAGE_CONFIGURED === "true";
}
