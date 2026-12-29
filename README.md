# Minecraft

Launch and control an isolated Minecraft Java client from the command line.

## Components

| Directory | Purpose |
| --- | --- |
| [cli](cli/README.md) | The `@mizius/minecraft` package installs and controls managed game instances. |
| [mod](mod/README.md) | The Fabric client mod receives local commands and performs game actions. |
| [skills](skills/minecraft/SKILL.md) | The agent skill explains the CLI workflow. The package bundles a copy. |

## Start and control a client

Install Node.js 22 or newer on Windows, Linux x64, or macOS. Install the public npm package.

```powershell
npm install --global @mizius/minecraft
minecraft launch --json
minecraft control state --json
```

The first launch downloads the required game files. The client uses an offline profile. Authenticated multiplayer servers and Realms require a signed-in account.

Run `minecraft update` to install the latest stable CLI release. The CLI also checks for updates before starting each new client and resumes the launch after an update.

Use the CLI commands to inspect and control the game.

```powershell
minecraft control screenshot --output .\screen.png
minecraft control record start --json
minecraft control record stop --json
minecraft control key W --action hold
minecraft control key W --action release
minecraft control click 640 360 --button left
```

The default window stays visible without taking foreground focus. Use `--foreground` to give it focus when it starts. The client listens for commands only on loopback.

The mod and CLI package use the shared version in [`project.properties`](project.properties). Update its `version` property to change both versions.

## Development

Build the mod from its directory.

```powershell
cd mod
.\gradlew.bat assemble
```

Build the CLI from its directory.

```powershell
cd cli
npm ci
npm run build
```

`npm pack` builds the CLI and mod, bundles the compiled mod, compatibility metadata, and skill, then creates the package archive.

## Releases

The `release.yml` workflow runs on pushes to `main` and can also run manually on `main`. It compares the stable version in `project.properties` with the latest GitHub release. If the version is newer, or no release exists, it builds and publishes a release tagged `v<version>` with the packaged `minecraft.tgz` attached. Otherwise it skips the build. It then publishes the same tested archive to npm using trusted publishing. See [npm release setup](cli/README.md#npm-release-setup) for the required account settings.

See the [CLI release instructions](cli/README.md#publishing) for version updates and release permissions. Publishing and installing public releases do not require an npm account.


## macOS

macOS clients work on Apple Silicon and Intel. Managed data lives under
`~/Library/Application Support/mizius/Minecraft` and Java downloads automatically.

## Linux

Linux x64 clients use the XDG data directory and download their own Java runtime.
The CLI installs [Linux display dependencies](cli/README.md#linux-setup) automatically.
It uses the desktop when available and manages a virtual display in headless sessions.
