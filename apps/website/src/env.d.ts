/// <reference types="astro/client" />

interface ImportMetaEnv {
  /**
   * The Cloud app URL for the header's Sign in button. Unset by default and in
   * forks, so a self-hosted build never points at Protoyard Cloud.
   */
  readonly PROTOYARD_CLOUD_URL?: string;
  /** Where the gallery lives in the composed site (default `/gallery/`). */
  readonly PROTOYARD_GALLERY_PATH?: string;
}
