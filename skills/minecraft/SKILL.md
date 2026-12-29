---
name: minecraft
description: Launch and control a Minecraft Java client.
---

# Minecraft

Use the `minecraft` command to start and control a Minecraft client.

## Installation

Run `npm install -g @mizius/minecraft`. The CLI downloads Java automatically.

On Linux, use the same launch command on desktops and in headless sandboxes. The CLI installs missing display dependencies on supported Linux systems and uses the desktop when available. Otherwise it starts a virtual display with software rendering and closes it when Minecraft exits.

## Start and inspect

1. Run `minecraft versions --json` to see supported versions and the default.
2. Start the requested version with `minecraft launch [version] --username Agent --json`. Use a valid offline profile name. The command waits until the game accepts commands.
3. If another managed client is already running, inspect it with `minecraft status --json`. Reuse it if it is the requested version. Run `minecraft stop --json` before switching versions.
4. Inspect the screen with `minecraft control state --json` or save a screenshot with `minecraft control screenshot --output <file>` before acting.

## Control the client

- Use `minecraft control join <server-address>` to connect to a server. Check state and screenshots while the client connects.
- Use `minecraft control click <x> <y>` to click at screenshot coordinates. The origin is at the top left.
- Use `minecraft control move <x> <y>`, `minecraft control drag <x1> <y1> <x2> <y2>`, and `minecraft control scroll <amount>` for mouse input.
- Use `minecraft control key <name> --action press`, `hold`, or `release` for keyboard input. Key names follow GLFW, such as `W`, `LEFT_SHIFT`, `ENTER`, and `ESCAPE`.
- Use `minecraft control type <text>` to enter text in an open interface. Open chat with `minecraft control key T` before typing chat text, then use `minecraft control key ENTER` to send it.
- Use `minecraft control execute <command>` only when the current server grants the required permission.
- Use `minecraft control logs [query]` to inspect recent client log lines.
- Use `minecraft control record start` before an interaction and `minecraft control record stop` afterward to save a silent MP4 of the game view. The command output contains the recording path. Recordings stop automatically after ten minutes.
- Use `minecraft control batch <json-array>` to run a short sequence of commands without interleaving another control action.
- Release held keys and mouse buttons after each movement or interaction. Held inputs expire after 30 seconds without game commands.
- Treat the client as one shared instance. Do not send overlapping controls from separate agents.
- After joining a server, opening a menu, or changing screens, inspect state with `minecraft control state` before sending more input.
- If the client stops responding, inspect its state and screenshot. Restore a minimized window and close blocking screens before retrying.

## Limits

The CLI uses an offline profile and does not sign in to a Microsoft account. Servers and Realms that require authenticated online accounts reject this profile. Authentication errors in client logs are expected for those services.

The managed client supports Windows, Linux x64, and macOS. By default, the CLI stores data in these directories.

- Windows uses `%LOCALAPPDATA%\mizius\Minecraft`.
- macOS uses `~/Library/Application Support/mizius/Minecraft`.
- Linux uses `$XDG_DATA_HOME/mizius/Minecraft` or `~/.local/share/mizius/Minecraft`.

Set `mizius_minecraft_home` to override the managed directory on any platform.

The default window is 1280×720 with GUI scale 2 and FOV 90. Sprint uses R. The client mutes master volume and does not pause on focus loss. New instances use the Custom graphics preset, 4 chunk render distance, 2 chunk simulation distance, and a 60 FPS cap. Existing instance settings remain unchanged.

Run `minecraft --help` for all commands. The command port defaults to 8765. Use `--port` to select another free port. The CLI reserves port 18765 while installing, starting, or stopping a client.
