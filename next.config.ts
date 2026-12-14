import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  outputFileTracingIncludes: {
    "/api/companion/download": ["./browser-extension/manifest.json","./browser-extension/website.js","./browser-extension/background.mjs","./browser-extension/controller.mjs","./browser-extension/page-bridge.mjs","./browser-extension/panel.html","./browser-extension/panel.mjs","./browser-extension/panel.css","./browser-extension/protocol.mjs","./browser-extension/icon.png","./browser-extension/README.md","./browser-extension/PRIVACY.md"],
    "/api/assistant/starter-kit": [
      "./assistant-client/START-HERE.md",
      "./assistant-client/Start-CreatorCrew.cmd",
      "./assistant-client/setup.mjs",
      "./assistant-client/antigravity-config.mjs",
      "./assistant-client/bridge.mjs",
      "./assistant-client/write-preflight.mjs",
      "./assistant-client/GEMINI.md",
      "./assistant-client/skills/creatorcrew/SKILL.md",
    ],
  },
  outputFileTracingExcludes: {
    "/api/companion/download": ["./browser-extension/protocol.d.mts"],
    "/api/assistant/starter-kit": [
      // Keep simple patterns compatible with both Turbopack and NFT. The
      // post-build exact-manifest check rejects any future unapproved asset.
      // Local operator instructions must NEVER be included in runtime uploads.
      "./assistant-client/antigravity-operator/START-HERE.md",
      "./assistant-client/antigravity-operator/FIRST-CHECK.md",
      "./assistant-client/antigravity-operator/TASK-TEMPLATE.json",
      "./assistant-client/antigravity-operator/prepare-task.mjs",
      "./assistant-client/antigravity-operator/**/*",
      "./assistant-client/README.md",
      "./assistant-client/gemini-extension.json",
      "./assistant-client/launch-antigravity.mjs",
      "./assistant-client/launch-gemini.mjs",
      "./assistant-client/native-antigravity-settings.json",
      "./assistant-client/policies/local-safety.toml",
      "./assistant-client/policies/**/*",
      "./assistant-client/.private/connection.json",
      "./assistant-client/.private/**/*",
      "./assistant-client/workspace/GEMINI.md",
      "./assistant-client/workspace/.agents/mcp_config.json",
      "./assistant-client/workspace/.agents/skills/creatorcrew/SKILL.md",
      "./assistant-client/workspace/**/*",
    ],
  },
  headers(){return[{source:"/:path*",headers:[
    {key:"X-Content-Type-Options",value:"nosniff"},
    {key:"X-Frame-Options",value:"SAMEORIGIN"},
    {key:"Content-Security-Policy",value:"frame-ancestors 'self'"},
    {key:"Referrer-Policy",value:"strict-origin-when-cross-origin"},
  ]}];},
  experimental: { optimizePackageImports: ["lucide-react"] },
};

export default nextConfig;
