# RANOVA Live Market — official Android and iOS codebase

The Expo application in this directory is the primary mobile development target. Existing hosted and wrapper applications remain intact until migration and release validation are complete.

## Development

Use Node.js LTS, install dependencies with npm, configure `.env` using the existing marketplace project URL and publishable key only, and run `npx expo start`. On Windows PowerShell use `npx.cmd expo start`.

## Marketplace contracts

Read active `ranova_seller_products` and `ranova_seller_stores` through existing RLS. Do not rename database tables, expose privileged keys, or implement client-side payment authority. Existing server functions remain the source of truth for order, payment and seller operations.

## Release gates

Catalog and navigation are implemented but require device verification. Authentication, cart, checkout, seller operations, orders and messaging must be migrated and tested before release. Verify existing store application identifiers and signing before changing them. Run Expo Doctor and Android/iOS device tests; do not distribute incomplete builds as production releases.
