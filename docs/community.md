# Community setup and testing

Community appears after **My Site** and opens at `/feed`. New accounts use a +91 SMS code and then create a builder profile. Existing members can keep using email and password, browse Community, and verify a phone on their existing account when they want to participate. Phone-only accounts sign in with an SMS code.

## Supabase and India OTP

Email signup remains active while `NEXT_PUBLIC_PHONE_AUTH_ENABLED` is unset or false. After configuring SMS, set this variable to `true` in Preview and redeploy to test. After successful delivery and linking tests, enable it in Production and redeploy. The flag controls the interface. Members with a confirmed email or phone can create a builder profile, upload files and manage their own posts. Likes, comments and interests require phone verification.

1. Start with a disposable Supabase project. Apply `001_init.sql` and `002_service_providers.sql` if the project is new, then apply [003_community.sql](../supabase/migrations/003_community.sql) in the SQL editor or via your existing migration workflow. After 003, apply [004_community_email_posts.sql](../supabase/migrations/004_community_email_posts.sql) to allow confirmed email accounts to publish. On a database with 003 already installed, apply only 004. Review and test it before applying.
2. In Supabase **Authentication → Providers → Phone**, enable the Phone provider and configure an SMS provider that supports delivery to India. For Twilio SMS, enter the Twilio **Account SID**, **Auth Token**, and **Messaging Service SID**, and configure the sender and an approved India SMS template in Twilio. Put `{{ .Code }}` where Supabase should render the OTP. Match the provider-approved template and sender configuration. Keep email authentication enabled for existing accounts. [Supabase phone login](https://supabase.com/docs/guides/auth/phone-login) · [Twilio India SMS guidelines](https://www.twilio.com/en-us/guidelines/in/sms)
3. Complete the provider's India DLT setup for the chosen route, including the registered entity, sender header and OTP template where required. Confirm support with the provider, then check actual delivery with an authorized Indian test number. Use a six-digit code and set an appropriate expiry and a 60-second minimum resend interval in Supabase. Review **Authentication → Rate Limits** for OTP sends and verification. The app also displays a 60-second cooldown. [Supabase Auth limits](https://supabase.com/docs/guides/auth/rate-limits)
4. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local` or the deployment environment. Community storage requires the server-side `SUPABASE_SECRET_KEY` or `SUPABASE_SERVICE_ROLE_KEY`. Keep the SMS settings in Supabase and the storage credential in server-only environments. Set Supabase Storage's global upload limit to at least 50 MB if you want to support videos up to the app limit. Uploads go directly to Supabase over signed URLs.
5. Reports live in `public.feed_reports` and can be reviewed in the Supabase Table Editor by a project administrator. Likes, comments and interests generate in-app alerts. Push and WhatsApp can be added separately.

## Access and media lifecycle

Signed-in members can browse open posts and closed posts marked fulfilled. Publishing requires a builder profile and a verified email or phone. The membership date uses the original auth signup timestamp. Exact age and the profile PIN are restricted to the account owner. Phone numbers are returned only to the other party of a specific interest or reply after explicit consent.

The separate private `buildspace-community` bucket issues short-lived links only after checking post or profile visibility. Already-issued read links can last up to five minutes. The receipt and tracker storage policies are untouched. Upload limits are five attachments per post, 5 MB per image, 10 MB per PDF, and 50 MB per video. Direct uploads show progress. A failed large upload requires restarting that file. [Supabase resumable upload guidance](https://supabase.com/docs/guides/storage/uploads/resumable-uploads)

Deleting an auth user cascades their profile, posts, and related community records. Orphaned files from deleted data, removed attachments and abandoned uploads qualify for cleanup after 24 hours. From a trusted environment with the intended project credentials, run `node --env-file=.env.local scripts/cleanup-community-media.mjs` using Node 20 or later, or run the script with the relevant variables already injected. Each run processes up to 200 paths. Schedule it in an authorized environment for ongoing cleanup. The script uses the Storage API for object deletion.

## Acceptance checks on a test project

- Run `npm test`, `npm run lint` and `npm run build`. Set test-project Supabase variables before building or starting the app.
- With an account whose email and phone are both unconfirmed, check that the feed is readable and writes are blocked. Link a phone and confirm the auth user ID and existing My Site projects stay with that account.
- With a new number, test the OTP, resend cooldown, wrong or expired code, onboarding and subsequent SMS login. Switch between English and Hindi.
- Publish a requirement with image, video and PDF attachments. Check media previews and signed access, filters, pagination, share links and close/delete. With a second verified account, check reactions, comments, interests and unread alerts.
- Confirm a third account cannot see interest messages or shared phone numbers. Test opt-in on both sides of an interest, then test blocking and reporting. Verify that signed-out viewers cannot reach post details or get media links.
