/** Google token responses use spaces; linked-account storage can also use commas. */
export function parseGoogleScopes(value: string | null | undefined): string[] {
  return [...new Set((value ?? "").split(/[\s,]+/).filter(Boolean))];
}

export function hasGoogleScope(value: string | null | undefined, required: string): boolean {
  return parseGoogleScopes(value).includes(required);
}
