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
2. Set `IMAGE_PROVIDER=openai` and `OPENAI_API_KEY` using an OpenAI API project with billing and access to the image model. Keep the key in server environment settings. The defaults are `OPENAI_IMAGE_MODEL=gpt-image-2.5-flare` and `OPENAI_VISION_MODEL=gpt-4.1-mini`. [OpenAI API quickstart](https://developers.openai.com/api/docs/quickstart)
3. Run `npm install` and `npm run dev`. Sign in and open `/visualizer`. Upload a JPG, PNG, or WEBP up to 10 MB. For an MP4 or MOV up to 50 MB, scrub to a frame and select **Use this frame**. Check the suggestions, generate a variation, drag or use the keyboard on the comparison slider, download the PNG, and select **Refine with new prompt**. Test **Cancel** while a generation is in progress. Video playback depends on your browser and the clip codec.
4. Run `npm test` for the request validation and provider tests. Run `npm run build` to verify the production build. The tests use simulated provider responses and require no API key.

The browser compresses the selected still or extracted frame before upload. The server validates and re-encodes it, checks content with OpenAI Moderation, and processes images in memory. The provider receives the selected image and prompt for processing under its data controls. BuildSpace stores up to nine small thumbnails per signed-in account in the current browser. **Clear history** removes those thumbnails. [OpenAI API data controls](https://developers.openai.com/api/docs/guides/your-data)

On Vercel, set the server environment variables and use the Node.js runtime with Fluid compute for the configured generation timeout. Set `NEXT_PUBLIC_SITE_URL` if the production domain differs. The workspace sends compressed WebP previews within the function payload limit and converts the selected preview to PNG in the browser. The instance-local IP limit allows six output variations per ten minutes and twelve suggestion requests per five minutes. Instances and regions have independent counters. [Vercel Functions limits](https://vercel.com/docs/functions/limitations)

### Switching providers

`src/lib/imageProvider.ts` defines the adapter contract for editing, vision suggestions, and moderation. `openai` is implemented. The `gemini` selector is a placeholder that returns a configuration error. To add Gemini, implement the three adapter methods, add its server credentials to `.env.example`, then set `IMAGE_PROVIDER=gemini`. When changing the OpenAI image model, use one that supports the Images Edit endpoint, WebP output, and the requested variation count. [OpenAI image edit reference](https://developers.openai.com/api/reference/resources/images/methods/edit)

## Product notes

- The app remains free at launch and contains extension points for premium features.
- Live Supabase or Google Maps credentials are optional; the app gracefully falls back to mock-safe data until configured.
- The current build is a product-ready scaffold for handoff and iteration rather than a final production deployment.
