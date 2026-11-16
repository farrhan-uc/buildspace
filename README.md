# BuildSpace

A premium construction-cost estimation experience for Indian homeowners, contractors and engineers.

This project includes a working Next.js + TypeScript + Tailwind scaffold for the BuildSpace product plan, with an estimation engine, project wizard, supplier discovery, visualizer, and report export flow.

## Included

- Premium marketing landing shell
- Protected app shell with mock-safe auth fallback
- Project wizard with live estimator and editable rate overrides
- Supabase-backed supplier discovery with opt-in GPS, manual address search, approval and user ratings
- 3D house visualizer using React Three Fiber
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

## Supplier discovery setup

Supplier search uses the existing Supabase project. Apply `supabase/migrations/002_supplier_discovery.sql` after the initial schema migration. The migration adds address search fields, approval status, real user-submitted ratings, indexes, and database-side distance/radius filtering. Keep the existing `supabase/rls.sql` policies applied; the migration also installs the supplier-specific policies needed by the feature.

Users must sign in to submit or rate suppliers. Submissions are private until an admin reviews them. To enable the review queue, set `SUPABASE_SERVICE_ROLE_KEY` as a server-only deployment secret. Grant administrators the Supabase Auth **app metadata** claim `{"role":"admin"}` (not user metadata), then have them refresh their sign-in. Admins can approve and verify a listing, publish it without a verification badge, or reject it. The service-role key must never be exposed through a `NEXT_PUBLIC_` variable.

GPS is requested only after the user presses **Use my location**. A GPS search sends the selected coordinates and radius to the app API; the app does not save coordinates or reverse-geocode them. Without GPS, city, area, district, and PIN searches match stored supplier address data and do not claim a distance. Distances are calculated only for suppliers with stored coordinates. There is no configured geocoder or embedded map provider, so the app uses address-based Maps links only when supplier location data exists.

Supplier listings and contact details come only from approved Supabase rows. User ratings are calculated from one rating per signed-in account; no sample businesses, prices, distances, or ratings are inserted. The directory currently supports 19 material categories.

## Product notes

- The app remains free at launch and contains extension points for premium features.
- The supplier directory does not require a paid maps, geocoding, or places API.
- The current build is a product-ready scaffold for handoff and iteration rather than a final production deployment.
