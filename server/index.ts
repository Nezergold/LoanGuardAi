import { createApp } from './app';
import {
  env,
  isGeminiKeyConfigured,
  isServerSupabaseConfigured,
} from './config/env';

async function main(): Promise<void> {
  const app = await createApp();

  app.listen(env.port, env.host, () => {
    console.log(
      `LoanGuard AI server on http://${env.host}:${env.port} (${env.nodeEnv})`
    );

    if (!isGeminiKeyConfigured()) {
      console.warn(
        '[warn] GEMINI_API_KEY is missing. The AI routes use the built-in fallbacks until you set it in .env.'
      );
    } else {
      console.log(`[info] AI model: ${env.geminiModel}`);
    }

    if (isServerSupabaseConfigured()) {
      console.log('[info] API guards are on: sign-in token check and rate limit.');
    } else {
      console.log(
        '[info] Local demo mode: API routes run without a sign-in token check. Add Supabase keys to .env to switch it on.'
      );
    }
  });
}

main().catch((err) => {
  console.error('[server] failed to start:', err);
  process.exit(1);
});
