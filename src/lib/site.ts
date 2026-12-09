// Build-time public origin used for social-card and canonical URLs.
// APP_ORIGIN is a runtime-only variable, so static pages cannot read it.
export const SITE_URL =
  process.env.SITE_URL ??
  "https://openinnovation-dev.proudsky-1e27135f.northeurope.azurecontainerapps.io";

export const SITE_NAME = "OpenInnovation";
export const SITE_DESCRIPTION =
  "Open-source software for internal hackathons, from registration to published results.";
export const SHARE_TITLE = "OpenInnovation: hackathons with receipts";
export const SHARE_DESCRIPTION =
  "Open-source software for internal hackathons. Teams edit freely; submitting freezes a numbered version, and judges score only that version.";
