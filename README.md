# HealthGuard Mod

HealthGuard Mod is a Reddit Devvit app that helps moderators triage multilingual self-harm, drug-safety, and medical-risk posts before they disappear in a busy queue.

It was built for the Reddit Mod Tools and Migrated Apps Hackathon.

## Demo

- YouTube demo: https://youtu.be/VNuC3Hv04Xs
- Devvit playtest: https://www.reddit.com/r/healthguardmod_dev/?playtest=healthguardmod

## What It Does

HealthGuard monitors new Reddit posts and comments, scores health and safety risk, and gives moderators an evidence-backed escalation path.

The demo covers four moderator-focused scenarios:

- English self-harm implication
- Spanish illegal drug encouragement
- Turkish dangerous Ozempic dosing advice
- German medical emergency symptoms

Dangerous drug and dosage details are redacted in the demo while preserving the moderation signal.

## Core Features

- Post and comment submit triggers through Devvit
- Moderator menu actions for escalation and false-positive handling
- Tiered risk scoring for crisis, drug-safety, and medical-risk language
- Multilingual local triage
- Optional Gemini Flash semantic review with `GEMINI_API_KEY`
- Human-in-the-loop flow for mod queue and modmail escalation

## Architecture

HealthGuard uses a hybrid detection pipeline:

- E1: local multilingual semantic dictionary and crisis phrase matching
- E2: drug and medical-safety checks
- E3: optional Gemini Flash review for deeper intent analysis

The app is designed to keep working without the optional AI layer. Local triage still provides useful risk scoring and evidence.

## Tech Stack

- Reddit Devvit
- TypeScript
- Node.js
- Hono
- Redis through Devvit
- Gemini Flash optional LLM layer
- Vitest
- ESLint
- Playwright and FFmpeg for demo generation

## Setup

Install dependencies:

```bash
npm install
```

Run checks:

```bash
npm run type-check
npm run lint
npm test
npm run build
```

Run a Devvit playtest:

```bash
npm run dev
```

Optional AI review:

```bash
cp .env.example .env
```

Then add:

```bash
GEMINI_API_KEY=your_key_here
```

## Safety Design

HealthGuard does not automatically DM users. Crisis and medical content should stay human-in-the-loop. The app is designed to surface urgent evidence to moderators so they can respond using the community's established safety process.

## Current Status

This is a working Devvit playtest prototype. It builds successfully, passes TypeScript checks, passes linting, and includes automated tests for the risk engine.
