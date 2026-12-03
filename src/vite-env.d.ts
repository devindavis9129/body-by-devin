/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

/** App version from package.json, injected at build time. */
declare const __APP_VERSION__: string;

interface ImportMetaEnv {
  /** Free USDA FoodData Central key from https://api.data.gov/signup. Optional. */
  readonly VITE_FDC_API_KEY?: string;
}
