# Env baked at build
> A debug rebuild bakes whatever `.env` names at build time (`android/app/build.gradle:78-84`, react-native-config), and a

## A debug rebuild bakes .env, so a preview sign-in gets 401 on a production build
<!-- meta: status=current confidence=verified scope=testing last-verified=2026-12-03 -->
A debug rebuild bakes whatever `.env` names at build time (`android/app/build.gradle:78-84`, react-native-config), and a Metro reload never changes it. Device runs from 2026-11-23 to 2026-12-02 used a preview build made by pointing `.env` at preview; `.env` names production (`AUTH_ISSUER=https://login.more.com`, `BASE_URL_HOME_API=https://www.more.com`) again since 2026-11-30. On 2026-12-03 a rebuild for `PLAN-holder-banner-and-shared-header-skeleton` (Samsung `RFGL517Q14Y`) therefore installed a production app over the preview sign-in: the Home greeting still showed the user, but every API call answered 401 with `www-authenticate: Bearer error="invalid_token", error_description="The issuer 'https://preview-login.more.com' is invalid"`, and the Orders tab showed "Something went wrong."

How to avoid: before a plan's rebuild step, check which environment `.env` names and which one the phone's build and sign-in use (logcat `OkHttp` lines name the hosts), and settle the environment with the owner before building. After a switch, the owner must sign out and sign in again on the phone. Production does serve the share routes: account B's Orders list and shared order 5305818380 load there (2026-12-03).
