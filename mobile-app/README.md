# RANOVA independent mobile foundation

This Flutter preview uses native Flutter navigation, not WebView. It uses the existing public offline catalog snapshot and the existing RANOVA design colors. Prices and availability are explicitly not live. No checkout, authentication, or seller actions are enabled.

## Generate platform projects and test
Install Flutter stable and Android SDK (Xcode on macOS for iOS). From this directory run:
```sh
flutter create --platforms=android,ios --org com.ranova --project-name ranova_marketplace .
flutter pub get
flutter analyze
flutter test
flutter run
```
Before release, set Android applicationId and iOS bundle identifier to the existing com.ranova.marketplace, verify signing and version codes against store records, and review generated permissions. Generated platform projects are not yet committed. Do not upload this preview to stores.

## Backend contract
Existing public tables: ranova_seller_products (product_status=active), ranova_seller_stores (store_status=active). Future live integration must use the existing publishable client key, existing RLS and authenticated server-side checkout functions. Never include service role credentials. No database changes are part of this milestone.
