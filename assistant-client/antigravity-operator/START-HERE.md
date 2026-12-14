# CreatorCrew in your Antigravity

Use your own signed-in Antigravity. Your Pro allowance stays with your account; no extra AI API is needed by this workflow.

1. Open the **CREATOR CREW** folder as your project in the official Antigravity app/IDE.
2. In a new native conversation, type **/creatorcrew-operator** and your task. Example: "Mera video ready hai. Pehle facts aur caption banao; Instagram only. Final review dikhao."
3. For the first check, open **FIRST-CHECK.md** here and run that read-only task yourself. It must confirm the correct channel and an existing reel, with no new upload, post or reply.

The project skill is already prepared at `.agents/skills/creatorcrew-operator/SKILL.md` under the CREATOR CREW root. If the app was already open, reload its skills or reopen this project using the app's normal controls. No global app configuration was replaced.

## What still needs your own screen

- Sign-in, Terms, project trust and browser permissions remain under your control.
- Antigravity's native browser must be available. Google currently documents browser automation for its IDE. App, IDE and CLI capabilities can differ: the Pro badge alone does not prove a browser is attached.
- Existing CreatorCrew private connector check currently says **unavailable**. It is optional for the browser route. Renew a channel connection only through CreatorCrew's normal signed-in permission review; never paste a connection file into chat.
- A native assistant can prepare and operate the existing supported website flows. It cannot make disconnected platforms, a disabled posting scheduler or unsupported DMs work merely by reading this skill.
- Automatic comments continue through CreatorCrew's separately configured background job, not through a Pro model left running forever.

## Your ordinary tasks

- "Mujhe mere niche aur Thane location se teen shootable ideas do."
- "Mere idea ka hook, camera angle aur story banao."
- "Is exact final video ko Instagram par post karna hai; pehle copy review karo."
- "Is already-posted video par sirf positive auto replies aur FULL keyword ka mera link set karo."
- "Is video ke actual results dekho aur next video ke liye ek experiment suggest karo."

A new video still needs its exact final file and destinations. Keep future dates/times explicit, including Asia/Kolkata. Previously posted videos must not be uploaded again.

Optional local task template: `TASK-TEMPLATE.json`. The preparation helper has no AI, browser, credential, social or billing access. Its output is a brief awaiting your native review; it never grants posting permission.

Official references:
- https://antigravity.google/docs/skills/
- https://antigravity.google/docs/mcp/
- https://antigravity.google/docs/ide/browser
- https://antigravity.google/docs/faq/