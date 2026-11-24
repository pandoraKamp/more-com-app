# Worktree Android build
> android/gradle.properties is gitignored; copy it into a new worktree before building.

## A git worktree has no android/gradle.properties, so the Android build fails
<!-- meta: status=current confidence=verified scope=build last-verified=2026-11-23 -->
`android/gradle.properties` is gitignored (`.gitignore:37`), so a fresh `git worktree` has none. Without it, `gradlew app:assembleDebug` fails while evaluating the project: `node_modules/react-native-worklets/android/build.gradle:113` reports "Could not get unknown property 'hermesEnabled' for project ':app'". Fix: copy the file from the main checkout into the worktree's `android/`. It may hold signing secrets, so copy it without printing it. It stays ignored in the worktree too. It is the only ignored file outside build output that the main checkout has and a worktree lacks.
