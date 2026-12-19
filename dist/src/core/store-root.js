import { homedir } from 'node:os';
import { isAbsolute, join } from 'node:path';
function isFullyQualifiedAbsolutePath(value, platform) {
    if (platform === 'win32') {
        // Reject drive-relative roots like `\pi-runtime` or `/pi-runtime` on Windows:
        // require a drive letter (`C:\...` / `C:/...`) or UNC root (`\\server\share`).
        return /^[A-Za-z]:[\\/]/u.test(value) || /^\\\\[^\\/]+[\\/][^\\/]+/u.test(value);
    }
    return isAbsolute(value);
}
/**
 * Resolve PI_BG_RUNTIME_ROOT to a fully qualified absolute runtime storage root.
 *
 * When set (absolute path or `~`-prefixed), task/fusion/delegate runtime
 * artifacts are stored under this root instead of `<cwd>/.pi`, keeping
 * project working trees free of `.pi/` runtime noise.
 *
 * - Unset or empty string returns undefined (default project-local layout).
 * - `~` and `~/x` (plus `~\x` on Windows) expand via os.homedir().
 * - Relative or Windows drive-relative values fail loudly instead of resolving
 *   against an unpredictable cwd or current drive.
 */
export function resolveBgRuntimeRoot(env = process.env, platform = process.platform) {
    const raw = env['PI_BG_RUNTIME_ROOT']?.trim();
    if (!raw)
        return undefined;
    const isHomePrefixed = raw === '~' || raw.startsWith('~/') || (platform === 'win32' && raw.startsWith('~\\'));
    const expanded = isHomePrefixed ? join(homedir(), raw.slice(1)) : raw;
    if (!isFullyQualifiedAbsolutePath(expanded, platform)) {
        throw new Error(`PI_BG_RUNTIME_ROOT must be a fully qualified absolute path or start with '~' (got: ${JSON.stringify(raw)})`);
    }
    return expanded;
}
//# sourceMappingURL=store-root.js.map