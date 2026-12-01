/**
 * What unimo's release mirror says the newest desktop release is, as the addresses of its files by system.
 * The mirror (signed-release.unimo.app, the project's `signed-release`) publishes a release only once its
 * signatures have been checked, and names it in latest.json: the manifest the desktop app updates itself from.
 */
const MIRROR = 'https://signed-release.unimo.app/';
export const MANIFEST = `${MIRROR}latest.json`;
const FORGE = 'https://code.nolog.cz/thinking.tools/unimo-desktop-app/releases/download';

/**
 * The files a new visitor installs from, out of a manifest. Windows and Linux install from the very files the
 * manifest names. A Mac does not: there the manifest names the bundle an installed app updates itself with, so
 * the Mac's address is that release's disk image, which only the forge has.
 * Throws on a manifest that is not the mirror's own: a version that is no version, or a file kept anywhere else.
 */
export function linksFrom(manifest) {
  const version = manifest?.version;
  if (typeof version !== 'string' || !/^\d+\.\d+\.\d+$/.test(version)) {
    throw new Error(`latest.json names no version: ${JSON.stringify(version)}`);
  }
  const mirrored = platform => {
    const url = manifest.platforms?.[platform]?.url;
    if (typeof url !== 'string' || !url.startsWith(MIRROR)) {
      throw new Error(`latest.json has no file of the mirror's for ${platform}: ${JSON.stringify(url)}`);
    }
    return url;
  };
  return {
    mac: `${FORGE}/v${version}/unimo_${version}_universal.dmg`,
    windows: mirrored('windows-x86_64'),
    linux: mirrored('linux-x86_64-appimage'),
  };
}
