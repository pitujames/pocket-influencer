# 🎬 Pocket Influencer
### *"0–2s Hooks. 28s Prompter. 1-Take Viral Videos."*

[![Live Production](https://img.shields.io/badge/Live%20App-Vercel-000000?style=for-the-badge&logo=vercel)](https://pocketinfluencer.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-16.4.1-000000?style=for-the-badge&logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org)
[![Tests](https://img.shields.io/badge/Smoke%20Tests-69%2F69%20Passed-00F076?style=for-the-badge)](#)

---

## 💡 Overview

**Pocket Influencer** (CreatorCrew Studio) is an AI-powered on-set director and teleprompter companion built for short-form video creators across YouTube, Instagram, Facebook, Threads, Pinterest, and Snapchat.

Unlike generic AI tools that generate long text essays, Pocket Influencer focuses on **camera-ready execution**:
1. **0–2s Thumb-Stopping Hooks:** Retention-calibrated visual hooks designed to stop aggressive swiping.
2. **28s Precision Teleprompter:** Speed-controlled mobile prompter built for zero-fumble, 1-take shoots.
3. **Forensic Competitor Radar:** 3-tier outlier analysis reverse-engineering viral short-form videos into actionable channel DNA.
4. **Automated Engagement & Publishing:** Cross-platform OAuth integrations and automated comment workflows.

---

## 🛠️ Tech Stack

- **Framework:** Next.js 16.4.1 (App Router, Turbopack), React 19, TypeScript
- **AI SDK & Providers:** Vercel AI SDK (`ai`), Anthropic, Google Gemini, OpenAI (BYOK)
- **Database & ORM:** PostgreSQL with Drizzle ORM (`drizzle-orm`, `postgres`)
- **Auth & Storage:** `better-auth`, `@vercel/blob`
- **Testing & QA:** Vitest (`vitest run`), 61 compiled routes, 69/69 live smoke tests verified

---

## ⚙️ Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env.local

# 3. Run database migrations
npm run db:migrate

# 4. Start development server
npm run dev
```

---

## 👤 Author

**Prathmesh Joshi**
- **GitHub:** [@prathmeshjoshi-0](https://github.com/prathmeshjoshi-0)
- **LinkedIn:** [Prathmesh Joshi](https://www.linkedin.com/in/prathmesh-joshi-09524443a/)
- **Live Demo:** [pocketinfluencer.vercel.app](https://pocketinfluencer.vercel.app)
