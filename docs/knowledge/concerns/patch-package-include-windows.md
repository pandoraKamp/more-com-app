# Patch package include windows
> On Windows, patch-package 8.0.1 matches `--include` against backslash paths (`node_modules/patch-package/dist/filterFile

## patch-package --include regexes see backslash paths on Windows, so a forward-slash pattern silently produces no patch
<!-- meta: status=current confidence=verified scope=patch-package-include-windows last-verified=2026-11-13 -->
On Windows, patch-package 8.0.1 matches `--include` against backslash paths (`node_modules/patch-package/dist/filterFiles.js`). A regex with a forward slash, such as `--include "internal/nativeInterface\.(ts|js)$"`, therefore matches nothing, and the run prints "There don't appear to be any changes" and writes no patch. Use a path-separator-agnostic regex instead: `--include "internal.nativeInterface[.](ts|js)$"` generated `patches/@react-native-community+netinfo+9.5.0.patch` with exactly 3 files on 2026-11-12. Pass `--include` at all whenever the package has Gradle output under `android/build/`, because the default exclude is only `^package\.json$`.
