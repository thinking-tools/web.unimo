/**
 * Where the files of a desktop release are.
 * The release mirror (signed-release.unimo.app, the project's `signed-release`) publishes a release only once
 * its signatures have been checked, and names it in latest.json: the manifest the desktop app updates itself
 * from. The page's install part reads it (install.js), and so does the tool that writes the page's links
 * (tools/release.mjs).
 */
const MIRROR = 'https://signed-release.unimo.app/';
export const MANIFEST = `${MIRROR}latest.json`;
const FORGE = 'https://code.nolog.cz/thinking.tools/unimo-desktop-app/releases/download';

/**
 * The release a manifest names: its version, and the files a new visitor installs from, each under the name the
 * page marks its links with (`data-file`). The Windows setup and the AppImage are the very files the manifest
 * names. The others it does not name (a Mac's entry there is the bundle an installed app updates itself with),
 * so they are that version's files on the forge, under the names its release workflow gives them.
 * Throws on a manifest that is not the mirror's own: a version that is no version, or a file kept anywhere else.
 */
export function releaseFrom(manifest) {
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
  const forged = name => `${FORGE}/v${version}/${name}`;
  return {
    version,
    files: {
      dmg: forged(`unimo_${version}_universal.dmg`),
      exe: mirrored('windows-x86_64'),
      appimage: mirrored('linux-x86_64-appimage'),
      deb: forged(`unimo_${version}_amd64.deb`),
      rpm: forged(`unimo-${version}-1.x86_64.rpm`),
    },
  };
}
