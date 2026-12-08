// Build-time public origin used for social-card and canonical URLs.
// APP_ORIGIN is a runtime-only variable, so static pages cannot read it.
export const SITE_URL =
  process.env.SITE_URL ??
  "https://openinnovation-dev.proudsky-1e27135f.northeurope.azurecontainerapps.io";

export const SITE_NAME = "OpenInnovation";
export const SITE_DESCRIPTION =
  "A platform for running complete innovation events.";
export const SHARE_TITLE =
  "OpenInnovation: ideas deserve a fair path to impact";
export const SHARE_DESCRIPTION =
  "Run complete innovation events. Live work stays editable; the official submission stays fixed for judges.";
