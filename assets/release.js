/**
 * Where the files of a desktop release are.
 * The release mirror (signed-release.unimo.app, the project's `signed-release`) publishes a release only once
 * its signatures have been checked, and names it in latest.json: the manifest the desktop app updates itself
 * from. The page asks it which release is the newest (install.js), and so does the tool that writes the page's
 * links (tools/release.mjs).
 */
export const MANIFEST = 'https://signed-release.unimo.app/latest.json';
const FORGE = 'https://code.nolog.cz/thinking.tools/unimo-desktop-app/releases/download';

/**
 * The release a manifest names: its version, and the files a new visitor installs from, each under the name the
 * page marks its links with (`data-file`). The manifest is asked for the version alone. The files are that
 * version's on the forge, under the names its release workflow gives them: the forge keeps every release, while
 * the mirror keeps the last few, and of those only what an installed app updates itself with (no disk image, no
 * .deb, no .rpm). So a link written into the page goes on leading somewhere.
 * Throws on a manifest that names no version: nothing else of a manifest gets into an address.
 */
export function releaseFrom(manifest) {
  const version = manifest?.version;
  if (typeof version !== 'string' || !/^\d+\.\d+\.\d+$/.test(version)) {
    throw new Error(`latest.json names no version: ${JSON.stringify(version)}`);
  }
  const file = name => `${FORGE}/v${version}/${name}`;
  return {
    version,
    files: {
      dmg: file(`unimo_${version}_universal.dmg`),
      exe: file(`unimo_${version}_x64-setup.exe`),
      appimage: file(`unimo_${version}_amd64.AppImage`),
      deb: file(`unimo_${version}_amd64.deb`),
      rpm: file(`unimo-${version}-1.x86_64.rpm`),
    },
  };
}
