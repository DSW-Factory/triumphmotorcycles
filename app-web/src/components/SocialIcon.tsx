import type { SocialNetwork } from "@/content/campaign";

type SocialIconProps = {
  network: SocialNetwork;
};

export function SocialIcon({ network }: SocialIconProps) {
  switch (network) {
    case "facebook":
      return (
        <svg width={24} height={24} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path
            fill="#1877F2"
            d="M24 12.07C24 5.41 18.63 0 12 0S0 5.41 0 12.07c0 6.02 4.39 11.02 10.13 11.93v-8.44H7.08v-3.49h3.05V9.41c0-3.01 1.79-4.67 4.54-4.67 1.32 0 2.69.24 2.69.24v2.95h-1.51c-1.49 0-1.95.92-1.95 1.87v2.25h3.32l-.53 3.49h-2.79v8.44C19.61 23.09 24 18.09 24 12.07z"
          />
        </svg>
      );
    case "x":
      return (
        <svg width={24} height={24} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path
            fill="currentColor"
            d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
          />
        </svg>
      );
    case "youtube":
      return (
        <svg width={24} height={24} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path
            fill="#FF0000"
            d="M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.54 3.5 12 3.5 12 3.5s-7.54 0-9.38.56A3.02 3.02 0 0 0 .5 6.2 31.7 31.7 0 0 0 0 12a31.7 31.7 0 0 0 .5 5.8 3.02 3.02 0 0 0 2.12 2.14c1.84.56 9.38.56 9.38.56s7.54 0 9.38-.56a3.02 3.02 0 0 0 2.12-2.14c.33-1.9.5-3.87.5-5.8s-.17-3.9-.5-5.8z"
          />
          <path fill="#fff" d="M9.75 15.02V8.98L15.5 12z" />
        </svg>
      );
    default:
      return null;
  }
}