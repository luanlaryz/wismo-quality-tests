export function getVoltagentBaseUrl(): string {
  const raw = process.env.VOLTAGENT_BASE_URL || 'http://localhost:3141';
  return raw.replace(/\/$/, '');
}

export function isFullSellerPortalModeEnabled(): boolean {
  // Optional flag for scenarios that require real Seller Portal data.
  return process.env.WISMO_ENABLE_SELLER_TESTS === 'true';
}

