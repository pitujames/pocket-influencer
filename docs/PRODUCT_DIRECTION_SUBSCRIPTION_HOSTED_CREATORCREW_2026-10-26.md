# CreatorCrew: subscription-hosted assistants and future monetization

Decision record / proposed architecture — 26 October 2026, IST.

**Current correction:** consult `DEPLOYMENT_HANDOFF_2026-10-26.md`. A correct-account read-only Pro test passed; full plan storage did not. Completed source is deployed, but the three-account unattended consumer-worker proposal is unsupported by Google's current FAQ. Native task briefs are prepared, not dispatched. Older checkpoints and proposed capabilities below must not be presented as current completed acceptance.

**Status: a channel-scoped MCP private pilot is deployed and its production bridge check passed; the approved live TASTE & DARE grant remains separate from native model login. The first legacy Gemini host run failed with `UNSUPPORTED_CLIENT`. The official Antigravity replacement is now prepared after narrowly scoped native-settings approval. The user explicitly approved its Terms with optional interaction-data sharing OFF, and that onboarding step completed. However, native silent sign-in reused a different Starter account, not Taste & Dare Pro. No inference prompt was submitted; the session was closed without clearing credentials. Correct-account login, healthy in-session connector discovery and host-generated acceptance remain pending. Billing is not implemented.** See `CONNECT_OWN_PRO_IMPLEMENTATION_2026-10-26.md` for evidence. This is not an all-provider or whole-application production-readiness sign-off.

## User requirements

1. A creator who already pays for a supported AI assistant should be able to use CreatorCrew's tools and workflow inside that assistant, using its included AI allowance where officially supported.
2. Do not require a second paid model API merely because CreatorCrew's workflow is involved. Do not promise unlimited use, support for every subscription, or coverage of all external-service costs.
3. CreatorCrew must remain capable of earning revenue later. **Prices, charging basis, plans, payment provider, currency, launch timing and trial policy are TBD.** Do not invent prices, activate payments or grant perpetual free access as an incidental implementation choice.
4. Preserve the existing website, workspace data, Channel DNA, social identities, approval requirements and delivery reliability.
5. Existing no-spend and workspace-folder boundaries remain in force. No paid generation, billing activation, account grant or public send is authorized by this design record.
6. **Connect your own Pro is personal, like Bring your own API.** Each creator uses their own account with a revocable grant for their own selected channel. Taste & Dare's Google account, subscription and model must never become another creator's default or a pooled backend. No particular model is permanently selected by this implementation.

## Important distinction

There are two different architectures:

- **Current API-backed website:** CreatorCrew asks an external model API to generate ideas, plans and analysis. Logging in with a consumer Pro email does not automatically change those requests into subscription usage.
- **Proposed assistant-hosted workflow:** the user's chosen supported assistant does the reasoning inside its own official client. CreatorCrew supplies narrowly scoped data/actions through a connector. Skills describe how to execute the creator workflow. Results are saved back to the existing CreatorCrew project.

The second architecture is a feasible direction, not a universal way to turn a subscription into an unrestricted hosted API.

## Proposed components

| Component | Responsibility |
| --- | --- |
| Host assistant | Reasoning, writing and analysis under that host's supported user plan and limits. |
| CreatorCrew workflow skills | Channel setup, evidence-led ideas, retention/save/share planning, packaging, release review, engagement review and learning procedures. Adapt per host rather than pretending every host supports identical parallel-agent behavior. |
| Authenticated CreatorCrew MCP connector | Read authorized project context/comments/metrics; validate and save drafts; expose explicit, scoped actions. No unrestricted database, secret or account access. |
| Existing CreatorCrew backend | Authoritative saved state, workspaces, media references, approvals, deterministic delivery jobs, provider confirmations, audit history and feature entitlements. |
| Existing website | Dashboard, onboarding, project management, previews, account connections and independent account/billing management when later approved. |

**Critical cost boundary:** wrapping today's AI-generation endpoints in an MCP tool would still trigger today's model API charges. In the proposed subscription mode, generation must happen in the host; backend tools accept/validate/save the result without silently calling another LLM. All AI-call paths and fallback/repair behavior must be inventoried before acceptance.

Tools should retrieve only task-relevant user-authorized data. Social credentials stay server-side; the assistant never receives raw provider tokens. Users connect their own CreatorCrew workspace, not another person's subscription or a pooled consumer login.

## Official integration evidence checked

These are product-level capabilities, not verification of any user's subscription or a completed CreatorCrew integration.

| Host | Confirmed direction | Boundary |
| --- | --- | --- |
| Claude | Custom skills plus remote MCP connectors are supported, including Pro accounts | Normal host usage limits and account/workspace permissions apply. Do not enable paid usage credits to bypass limits without spending approval. |
| ChatGPT | Plugins can package skills, MCP tools and optional UI | Host/account permissions, publishing review and current monetization rules apply. This is separate from using an OpenAI API key in CreatorCrew. |
| Gemini / Google AI Pro | Current consumer route is Google's Antigravity family, not legacy Gemini CLI Google sign-in | The first live test hit the retirement boundary. Existing legacy quota docs are not sufficient eligibility evidence. Validate replacement setup, grants, no-overage and acceptance; never turn personal credentials into a shared server API proxy. |
| Grok | Official documentation describes custom MCP connectors inside Grok conversations | Account capability, limits, permissions and actual tool acceptance must be checked. This is not proof that every model/media feature is included. |
| Groq | GroqCloud has free/API usage tiers and usage-based Developer billing | Groq is not Grok. Do not label GroqCloud as a verified interchangeable consumer Pro subscription host. |

The available plugin-directory search returned no CreatorCrew match in this session. That is not a claim about every marketplace. No plugin was installed or connected.

## Commercial design requirements — not selected pricing

- Keep **AI host entitlement** separate from **CreatorCrew product entitlement**. Having Claude/Gemini/another Pro plan must not automatically grant every future paid CreatorCrew feature.
- Put workspace/feature checks on the server and apply them consistently across website and connectors. A downloadable skill alone is not a reliable paid-access boundary.
- Design optional plan/capability configuration, usage accounting and entitlement-change handling independently of any price or payment vendor. Do not impose billable meters or collect broad telemetry before the business model, disclosure and policy review.
- Candidate value being sold is CreatorCrew's workflow, project organization, integrations, storage/service capacity, approval controls and learning tools—not unlimited resale of a provider's consumer subscription.
- Offer no unsupported promise of “all AI and all services included.” Hosting, storage, research APIs, rendering/media generation and platform services can have separate quotas and costs.
- Do not charge simply because someone uses the ChatGPT surface, or degrade an equivalent feature specifically in that surface. Check each host's commercial-distribution terms before selecting a route.
- Do not implement checkout, subscriptions, auto-renewal, upgrades, tax/refund handling or payment-provider onboarding until explicitly selected and approved.

### ChatGPT-specific commercial constraint observed

Current official plugin rules permit access to an **existing paid service account**, but prohibit selling digital services/subscriptions or initiating/promoting upgrades through the plugin. Do not place a digital-subscription checkout or transactional upgrade link in its UI. Independent CreatorCrew service billing and connector access must be designed within those rules and reviewed before launch; this is not a blanket approval for any payment flow.

There is also a distinct official **ChatGPT plan usage** path for open-source and locally hosted apps. Current documentation directs paid or remotely hosted apps to an interest/approval route. Do not assume the existing public Vercel application automatically qualifies or ship a local-client workaround as a hosted subscription proxy.

## Acceptance requirements for a future implementation

1. Start with one supported host/account; do not promise all-provider parity before testing.
2. Connect to the correct user/workspace with least-privilege authorization and revocation. Test cross-user isolation and access expiry.
3. Complete a private idea-to-plan example using host reasoning and saved CreatorCrew state. Demonstrate that this mode performs no hidden external LLM calls, paid research fallback or model-key activation.
4. Verify result persistence and strict schema validation. Preserve unsupported/missing metrics as unavailable, not zero.
5. Keep the approved-content/delivery contract. Publishing, Stories, public replies and DMs require the appropriate exact-content approval and platform capability checks; tool invocation alone is not delivery confirmation.
6. Test host quota exhaustion and connector failures. Stop or offer an explicitly approved alternative; do not silently switch to paid API/usage credits.
7. Separate interactive AI work from deterministic background delivery. A subscription connector does not establish unlimited unattended 24/7 model execution after a chat closes.
8. Confirm host-specific distribution, privacy and commercial requirements before public release. Audit any dependency that could introduce charges.
9. Validate future entitlement transitions without selecting prices or activating real payments. Keep existing projects readable and avoid data loss.

## Sources

- [Claude custom connectors](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp)
- [Claude skills](https://support.claude.com/en/articles/12512176-what-are-skills)
- [Claude paid usage credits and limits](https://support.claude.com/en/articles/12429409-manage-usage-credits-for-paid-claude-plans)
- [Official OpenAI documentation: MCP plugins](https://learn.chatgpt.com/docs/extend/mcp)
- [ChatGPT plugin commercial rules](https://developers.openai.com/plugins/plugin-guidelines)
- [ChatGPT plan usage: current scope](https://developers.openai.com/siwc/token-sharing-open-source)
- [Gemini CLI extensions](https://geminicli.com/docs/extensions/)
- [Gemini CLI subscription quotas](https://geminicli.com/docs/resources/quota-and-pricing/)
- [Grok connectors](https://docs.x.ai/grok/connectors)
- [GroqCloud billing](https://console.groq.com/docs/billing-faqs)

The original record did not change code or accounts. The subsequent explicitly requested private-pilot implementation is tracked separately in the linked implementation report. No billing, public social action or shared consumer-model backend is introduced.
