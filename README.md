# Cyclewise 🌸

Cycle and PCOS tracking that's honest about what it can predict.

People with PCOS often have long, unpredictable cycles, and most period apps still show a single confident "next period" date. Cyclewise tracks cycles, symptoms, daily habits and health readings in one place. When cycles are irregular it shows a range instead of a date it can't stand behind. It also includes an AI coach that answers questions about your own logs, with safety checks enforced in code.

## Where this came from

Cyclewise was built for a women's health hackathon (Dec 4–6, 2026), starting from the code of [Pulse](https://github.com/Rajpreet12/pulse-wellness-tracker), a general wellness tracker I built in August 2026. The tracker, cloud sync and AWS backend come from Pulse. Built for this hackathon:

- **PCOS focus:** cycle and PCOS tracking moved to the center of the app, with irregular-cycle demo data and a date-range prediction for irregular cycles.
- **Cyclewise Coach:** an AI wellness coach (the open model gpt-oss-120b, served by Groq) with emergency detection and medication-advice filtering enforced in code.
- **Validation:** a reproducible test suite and report, [VALIDATION.md](VALIDATION.md), with baselines, before-and-after results and failure analysis.

## Features

- 🌸 **Cycle & PCOS tracking:** period start dates, flow and symptoms (acne, excess hair growth, fatigue and more), with cycle length, regularity and next-period prediction. Irregular cycles get a range, not a single date.
- ✨ **Cyclewise Coach:** answers questions about your own logged data and writes a weekly insight. It won't diagnose and won't give medication advice. Sign-in required.
- 🌊 **Daily habits:** sleep, hydration, movement and mood.
- ❤️ **Health readings:** blood pressure, blood sugar, fitness, hemoglobin, uric acid and thyroid, each classified against general reference ranges.
- 💊 **Medications:** dose scheduling and in-app reminders.
- 📋 **Doctor report:** a printable summary to bring to appointments.
- ☁️ **Cloud sync** with Cognito sign-in, or **local-only mode** where nothing leaves your browser.
- 🌞🌚 Dark and light mode.

## Responsible use

- **Safety checks run in code, not just in the prompt** (`backend/src/handlers/safety.mjs`):
  - Messages describing an emergency (heavy bleeding, bleeding in pregnancy, severe one-sided pelvic pain, chest pain, suicidal thoughts and others) get a fixed "seek help now" reply and never reach the model.
  - Any reply sentence that gives medication or dose instructions without deferring to a doctor is removed.
- **Tested, with known limits:** see [VALIDATION.md](VALIDATION.md). The test cases were written by the developer, not clinicians, and the cycle-prediction tests use simulated data.
- **The coach never diagnoses.** It's instructed never to say whether someone has PCOS, and to suggest what to bring to a clinician instead.
- **Human oversight:** the app points users to their doctor for diagnosis and medication decisions, and the doctor report is built for that conversation.
- **Privacy:**
  - Local-only mode keeps everything in your browser.
  - Signed-in data is stored in DynamoDB, scoped per user by Cognito.
  - The coach sends a summary of your last 30 days of logs (medication names, not doses) to Groq to answer you. Coach chat history stays on your device.
- **Cost limits:** each user has a monthly cap on coach messages (default 30), counted atomically in DynamoDB.

## Tech stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Recharts.
- **Backend (AWS):** Cognito, API Gateway (HTTP API), Lambda, DynamoDB, Secrets Manager and S3, defined as code with AWS SAM (`backend/template.yaml`).
- **AI:** gpt-oss-120b through the Groq API.


## Getting started

```bash
npm install
npm run dev
```

This works fully local-only with no setup. Cloud sync and the coach turn on when `VITE_API_URL`, `VITE_USER_POOL_ID` and `VITE_USER_POOL_CLIENT_ID` are set in `.env` (see the `backend/template.yaml` outputs after deploying).

## Deploying the backend

1. Store your Groq API key in AWS Secrets Manager (us-east-1) as a secret named `GroqApikey`. Use the AWS console, so the key doesn't end up in your shell history.
2. Bundle the coach, then deploy:

   ```bash
   npm run build:coach
   cd backend
   sam build
   sam deploy
   ```

3. Run `scripts/deploy-frontend.sh` to build the frontend and upload it to the stack's S3 bucket.

Optional parameters (`sam deploy --parameter-overrides ...`):

- `CoachMonthlyMessageLimit` (default `30`)
- `CoachModel` (default `openai/gpt-oss-120b`)
- `GroqApiKeySecretName` (default `GroqApikey`)

An existing stack keeps its previous parameter values on redeploy, so pass a parameter explicitly to change it.

## Validation

```bash
npm run validate
```

This runs the coach safety tests and the cycle-prediction evaluation. Results and methods are in [VALIDATION.md](VALIDATION.md).

## Disclaimer

Cyclewise is a personal tracking tool, not a medical device. It does not diagnose PCOS or any other condition. Reference ranges are general guidelines, not medical advice. Always consult a healthcare professional about your health.
