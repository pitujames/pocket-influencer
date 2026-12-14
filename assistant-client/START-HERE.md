# Your Pro assistant + your CreatorCrew channel

This is a Windows local-assistant starter, not a Google sign-in inside the website. Your own official assistant does the thinking; CreatorCrew supplies channel context and stores private drafts. Your subscription stays yours. Website AI buttons do not become a free Pro API.

## Set up once

1. Extract the ZIP into a folder you control. Do not run it inside the ZIP. The kit contains no Google software or private connection.
2. Install **Node.js 24 LTS** from [nodejs.org](https://nodejs.org/en/download) and Google's **official Antigravity CLI** from [Google's installation guide](https://antigravity.google/docs/install/). Use the interactive native client, not legacy Gemini CLI. An existing Gemini web/app subscription alone is not a connector. Your account, region and chosen model must be supported by Antigravity.
3. On CreatorCrew's **Connect Your Pro** page, choose your channel and review draft-only permissions. Save the separately downloaded `connection.json` into this starter's `.private` folder. Never paste that file or token into any AI chat. An existing valid connection can be reused; do not create another merely to update the kit.
4. Double-click **Start-CreatorCrew.cmd**. It prepares only a dedicated `workspace` folder and shows its location. It does not install software, launch a model, read your connection secret, change Google settings, accept Terms or sign in for you. If Windows cannot find Node, install it and reopen the starter.
5. Open a terminal in the displayed `workspace` folder and start the **official interactive Antigravity CLI yourself**. Sign in to your own intended Google account. Review Google's Terms/data-sharing choices, keep extra AI credits **OFF**, and use review/Ask mode. Trust only this workspace if prompted. In `/mcp`, wait for **creatorcrew-personal** to be healthy. Approve the connector's channel-read/private-draft tools as appropriate; file, shell and web access are not needed for this workflow.

Do not overwrite existing global Antigravity settings or MCP servers. The starter writes only its own workspace config. Native sign-in/settings stay in Google's normal application locations and remain under your control. If using Antigravity IDE instead, its raw MCP configuration can use the generated `workspace/.agents/mcp_config.json`; review and merge, never replace your existing servers. Other host clients and the standalone Antigravity App have not been accepted by this starter pilot.

## First prompt — copy this, not your private connection

> Use the CreatorCrew skill. First check connection status and read my channel DNA. Tell me which channel is connected. Suggest three genuinely distinct, practical video ideas; let me choose before saving. Then create and save a complete private plan using the paged plan contract. Confirm the saved project link and that it is unapproved. Use only this official assistant's included allowance and CreatorCrew tools. No other AI API, paid research, public posts, replies or DMs. Stop on a quota or permission limit.

## What happens next

The chosen idea and full plan should appear in **CreatorCrew → Project Library**. Review the saved plan there, then continue Edit and the normal release approval flow. A drafted reply is not a delivered reply; an assistant connection is not posting approval. No public-delivery tools are in this kit.

Connection created, connector healthy, Pro entitlement verified, idea generated and plan saved are **different checkpoints**. Do not call the whole setup successful until a real plan has been saved and reopened. The starter itself cannot verify Google entitlement or subscription limits. Live model acceptance may still be pending even when offline tests pass.

## If something stops

| Message | Next action |
| --- | --- |
| Only connection-help is available | Check that `.private/connection.json` exists, has not expired/revoked, and belongs to the selected channel; restart the native client after replacing it. |
| Private pilot unavailable | Your CreatorCrew login needs operator approval. A subscription purchase does not grant pilot access. |
| Node not found | Install Node.js 24 LTS from its official site, then reopen the starter. No paid API is needed. |
| Quota exhausted | Stop and wait for your official account's reset. Do not rotate accounts, turn on credits or switch to paid API billing. |
| Setup finds different configuration | Keep it unchanged. Extract the new kit into a fresh folder; copy a valid connection yourself only after checking the destination. |
| Contract/plan validation or revision conflict | Read all paged schema parts, fix the draft, or refresh project context. Never submit an empty save or weaken validation. |
| Unsupported client/account/model | Verify the official native product and entitlement; do not assume a Pro badge guarantees every model or integration. |

To disconnect, revoke the grant in CreatorCrew. It expires after seven days. Switching the workspace back to API mode revokes grants but does not silently activate a paid API provider. CreatorCrew hosting, storage, rendering and other services are separate from your AI subscription; this kit makes no pricing promises.

Official references: [MCP workspace setup](https://antigravity.google/docs/mcp/), [supported consumer usage](https://antigravity.google/docs/faq), [AI credits](https://antigravity.google/docs/cli/credits/).
