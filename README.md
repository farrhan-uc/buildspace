# BuildSpace

A premium construction-cost estimation experience for Indian homeowners, contractors and engineers.

This project includes a working Next.js + TypeScript + Tailwind scaffold for the BuildSpace product plan, with an estimation engine, project wizard, supplier discovery, visualizer, and report export flow.

## Included

- Premium marketing landing shell
- Protected app shell with mock-safe auth fallback
- Project wizard with live estimator and editable rate overrides
- Supplier discovery module with Kota fallback data and WhatsApp/contact actions
- AI Visualizer with image editing and video frame capture, plus the React Three Fiber preview at `/visualizer/3d`
- CSV export flow for project summaries
- Research, design and engine docs under `/docs`

## Quick start

```bash
npm install
npm run dev
```

## Validation

```bash
npm test
npm run build
```

## AI Visualizer

1. Copy `.env.example` to `.env.local`. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` for a Supabase project with email sign-in enabled. The workspace and both visualizer endpoints require an authenticated account.
2. For Workers AI, set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in the server environment. Use an account-scoped Workers AI token with inference permissions. Set `IMAGE_PROVIDER=workers-ai` to select it explicitly. On Vercel, add the variables to Production and redeploy after any edits. [Workers AI REST setup](https://developers.cloudflare.com/workers-ai/get-started/rest-api/)
3. Run `npm install` and `npm run dev`. Sign in and open `/visualizer`. Upload a JPG, PNG, or WEBP up to 10 MB. For an MP4 or MOV up to 50 MB, scrub to a frame and select **Use this frame**. Check the suggestions, generate a variation, drag or use the keyboard on the comparison slider, download the PNG, and select **Refine with new prompt**. Test **Cancel** while a generation is in progress. Video playback depends on your browser and the clip codec.
4. Run `npm test` for the request validation and provider tests. Run `npm run build` to verify the production build. The tests use simulated provider responses and require no API key.

The browser compresses the selected still or extracted frame before upload. The server validates and re-encodes it, checks the image and prompt for unsafe content, and processes images in memory. The selected provider receives the image and prompt under its data controls. BuildSpace stores up to nine small thumbnails per signed-in account in the current browser. **Clear history** removes those thumbnails. [Workers AI data usage](https://developers.cloudflare.com/workers-ai/platform/data-usage/) · [OpenAI API data controls](https://developers.openai.com/api/docs/guides/your-data)

On Vercel, set the server environment variables and use the Node.js runtime with Fluid compute for the configured generation timeout. Set `NEXT_PUBLIC_SITE_URL` if the production domain differs. The workspace sends compressed WebP previews within the function payload limit and converts the selected preview to PNG in the browser. The instance-local IP limit allows six output variations per ten minutes and twelve suggestion requests per five minutes. Instances and regions have independent counters. [Vercel Functions limits](https://vercel.com/docs/functions/limitations)

### Switching providers

`src/lib/imageProvider.ts` defines the adapter contract for editing, vision suggestions, and moderation. Leaving `IMAGE_PROVIDER` blank selects Workers AI if both Cloudflare credentials are set and falls back to OpenAI otherwise.

- `workers-ai` uses FLUX.2 Klein 4B to edit the uploaded reference and Llama 4 Scout for suggestions and basic safety checks. The edit model receives a reference up to 511 px on either side. Output size follows the selected aspect ratio, and each variation uses a separate edit call. `CF_ACCOUNT_ID` is accepted as an alias for the account ID. `CLOUDFLARE_AUTH_TOKEN` and `WORKERS_AI_API_TOKEN` are accepted as aliases for the token. [FLUX.2 reference images](https://developers.cloudflare.com/changelog/post/2026-01-15-flux-2-klein-4b-workers-ai/) · [Llama 4 Scout](https://developers.cloudflare.com/workers-ai/models/llama-4-scout-17b-16e-instruct/)
- `openai` uses `OPENAI_API_KEY` with `OPENAI_IMAGE_MODEL` and `OPENAI_VISION_MODEL`. The defaults are `gpt-image-2.5-flare` and `gpt-4.1-mini`. [OpenAI image edit reference](https://developers.openai.com/api/reference/resources/images/methods/edit)
- `gemini` is reserved for a future adapter.

## Product notes

- The app remains free at launch and contains extension points for premium features.
- Live Supabase or Google Maps credentials are optional; the app gracefully falls back to mock-safe data until configured.
- The current build is a product-ready scaffold for handoff and iteration rather than a final production deployment.

## Requirements Feed
- Route: `/requirements`; browse, post and interact with ordinary signed-in BuildSpace accounts. Site filters use the typed area or PIN. Quotes are visible only to the poster and the sender.
- Apply `supabase/migrations/003_requirements_feed.sql` to the same Supabase project used by BuildSpace. The file API uses the existing server-only `SUPABASE_SECRET_KEY` or `SUPABASE_SERVICE_ROLE_KEY`; never set these as public variables. Up to three safe converted WebP images plus one PDF, 3 MB per file. PDFs are downloaded, not embedded or sanitized. Posters should remove private details from the file before sharing. The poster can remove an attachment after publishing; previously downloaded copies cannot be recalled. Closing a requirement does not remove its attachments. Uploads go to a private bucket; drafts are visible only to the author.
- Before production: review the `requirement_reports` table in the trusted dashboard regularly. Set `requirement_posts.moderated_hidden` to true for posts removed after review. Keep the bucket private and do not add wildcard access policies. No new external provider or paid integration is required; normal database/storage quotas still apply.
- Smoke test with fictional data and two authorized accounts: create a draft and confirm the second account cannot open it; upload a JPG and a PDF, publish, then check from the other account that the files open and the comment is shared. Confirm a private quote is readable by those two participants only (use a third account to verify exclusion); check that signed-out users cannot download files, only the owner can edit/close, and the app hides closed posts from the open feed. Remove a published attachment from the owner account and confirm a signed-in member can no longer view or download it. Check that hiding the post in moderation blocks remaining attachments. Remove all synthetic assets and the test post afterward.
