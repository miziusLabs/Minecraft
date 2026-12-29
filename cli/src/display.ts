import { execFile, spawn } from 'node:child_process';
import { createConnection } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const exec = promisify(execFile);

function socketAvailable(socket: string): Promise<boolean> {
  return new Promise(resolve => {
    const connection = createConnection(socket);
    const finish = (available: boolean) => {
      connection.destroy();
      resolve(available);
    };
    connection.once('connect', () => finish(true));
    connection.once('error', () => finish(false));
    connection.setTimeout(1500, () => finish(false));
  });
}

async function desktopAvailable(): Promise<boolean> {
  const { DISPLAY, WAYLAND_DISPLAY, XDG_RUNTIME_DIR } = process.env;
  if (DISPLAY) {
    try {
      const { stdout } = await exec('xdpyinfo', [], { timeout: 2000 });
      // A reachable X socket alone does not guarantee a graphics-capable display.
      if (/^\s*GLX\s*$/m.test(stdout)) return true;
    } catch (error) {
      // Minimal desktops may have X11 without the diagnostic tools.
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        const local = /^(?:unix)?:([0-9]+)(?:\.\d+)?$/.exec(DISPLAY);
        if (!local || await socketAvailable(`/tmp/.X11-unix/X${local[1]}`)) return true;
      }
    }
  }
  if (!WAYLAND_DISPLAY) return false;
  if (path.isAbsolute(WAYLAND_DISPLAY)) return socketAvailable(WAYLAND_DISPLAY);
  return !!XDG_RUNTIME_DIR && socketAvailable(path.join(XDG_RUNTIME_DIR, WAYLAND_DISPLAY));
}

export async function startClient(java: string, args: string[], cwd: string, log: number, version: string) {
  const options = { cwd, detached: true, windowsHide: false };
  if (process.platform !== 'linux') {
    return spawn(java, args, { ...options, stdio: ['ignore', log, log] });
  }

  // Some npm installations skip lifecycle scripts. Recheck even when a desktop is present.
  const setup = fileURLToPath(new URL('../scripts/install-display.mjs', import.meta.url));
  await exec(process.execPath, [setup], { maxBuffer: 10 * 1024 * 1024 });

  // RenderPearl skips Mesa's CPU device by default. Keep hardware devices available.
  if (version === '26.4') args = ['-Drenderpearl.vulkan.allowcpudevice=true', ...args];
  if (await desktopAvailable()) {
    return spawn(java, args, { ...options, stdio: ['ignore', log, log] });
  }

  // xvfb-run allocates a display and private Xauthority directory, then waits for its command.
  // Java inherits the write end of the pipe on fd 3. Even a crash closes it, so cat exits
  // and xvfb-run cleans up after the launching CLI has gone away.
  const server = spawn('xvfb-run', ['-a', '-s', '-screen 0 1280x720x24 -noreset',
    'sh', '-c', 'printf "%s\\0%s\\0" "$DISPLAY" "$XAUTHORITY"; exec cat >/dev/null'],
    { detached: true, stdio: ['pipe', 'pipe', log] });
  const input = server.stdin!;
  const output = server.stdout!;
  try {
    const [display, authority] = await new Promise<string[]>((resolve, reject) => {
      const timeout = setTimeout(() => {
        // A stuck X server may never signal readiness to xvfb-run.
        if (server.pid && server.exitCode === null && server.signalCode === null) {
          try { process.kill(-server.pid, 'SIGTERM'); } catch { /* Already gone. */ }
        }
        reject(new Error('Virtual display startup timed out.'));
      }, 10_000);
      let data = '';
      server.once('error', reject);
      server.once('exit', () => reject(new Error('Virtual display exited during startup.')));
      output.once('error', reject);
      output.setEncoding('utf8').on('data', chunk => {
        data += chunk;
        if (data.endsWith('\0')) resolve(data.split('\0'));
      });
      output.once('close', () => clearTimeout(timeout));
    });
    if (!display || !authority) throw new Error('Missing virtual display settings.');
    const env: NodeJS.ProcessEnv = { ...process.env, DISPLAY: display, XAUTHORITY: authority,
      XDG_RUNTIME_DIR: path.dirname(authority), LIBGL_ALWAYS_SOFTWARE: '1', XDG_SESSION_TYPE: 'x11' };
    delete env.WAYLAND_DISPLAY;
    return spawn(java, args, { ...options, env, stdio: ['ignore', log, log, input] });
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message : String(cause);
    throw new Error(`Automatic virtual display setup failed. Check package manager access to install xvfb and xauth. ${reason}`, { cause });
  } finally {
    input.destroy();
    output.destroy();
    server.unref();
  }
}
