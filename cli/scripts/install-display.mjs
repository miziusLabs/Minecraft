import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

if (process.platform !== 'linux' || process.arch !== 'x64') process.exit(0);

// npm prepends package bin directories to PATH. Use system tools for privileged installs.
const env = { ...process.env, PATH: '/usr/sbin:/usr/bin:/sbin:/bin', DEBIAN_FRONTEND: 'noninteractive' };

function install(command, args) {
  const root = process.getuid() === 0;
  const result = spawnSync(root ? command : '/usr/bin/sudo', root ? args : ['-n', command, ...args], {
    env, stdio: ['ignore', 'inherit', 'inherit'],
  });
  if (result.status !== 0) {
    console.warn('Minecraft could not install Linux display dependencies. Check package repositories and root or passwordless sudo access.');
    return false;
  }
  return true;
}

function installedPackages(command, args, prefix = '') {
  const { stdout } = spawnSync(command, args, { env, encoding: 'utf8' });
  return new Set(stdout?.split('\n').filter(line => line.startsWith(prefix)).map(line => line.slice(prefix.length)));
}

function installDebian() {
  const installed = installedPackages('/usr/bin/dpkg-query', ['-W', '-f=${db:Status-Status} ${Package}\\n'], 'installed ');
  const required = [
    'xvfb', 'xauth', 'x11-utils', 'util-linux', 'libgl1', 'libgl1-mesa-dri', 'libglx-mesa0',
    'libxrandr2', 'libxcursor1', 'libxi6', 'libxinerama1', 'libegl1', 'libopengl0',
    'libvulkan1', 'mesa-vulkan-drivers',
  ].filter(name => !installed.has(name));
  const audioMissing = !installed.has('libasound2') && !installed.has('libasound2t64');
  if (!required.length && !audioMissing) return;
  if (!install('/usr/bin/apt-get', ['update'])) return;
  if (audioMissing) {
    const audio = spawnSync('/usr/bin/apt-cache', ['show', 'libasound2t64'], { env, encoding: 'utf8' });
    required.push(audio.stdout ? 'libasound2t64' : 'libasound2');
  }
  install('/usr/bin/apt-get', ['install', '-y', '--no-install-recommends', '--no-remove', ...required]);
}

if (existsSync('/usr/bin/apt-get')) {
  installDebian();
} else if (existsSync('/usr/bin/dnf')) {
  const installed = installedPackages('/usr/bin/rpm', ['-qa', '--qf', '%{NAME}\\n']);
  const packages = [
    'xorg-x11-server-Xvfb', 'xorg-x11-xauth', 'util-linux', 'mesa-dri-drivers', 'mesa-libGL',
    'mesa-libEGL', 'libglvnd-opengl', 'mesa-vulkan-drivers', 'vulkan-loader', 'libXrandr',
    'libXcursor', 'libXi', 'libXinerama', 'alsa-lib',
  ].filter(name => !installed.has(name));
  if (packages.length) install('/usr/bin/dnf', ['install', '-y', ...packages]);
} else if (existsSync('/usr/bin/pacman')) {
  const installed = installedPackages('/usr/bin/pacman', ['-Qq']);
  const packages = [
    'xorg-server-xvfb', 'xorg-xauth', 'xorg-xdpyinfo', 'util-linux', 'mesa', 'libglvnd',
    'vulkan-swrast', 'vulkan-icd-loader', 'libxrandr', 'libxcursor', 'libxi', 'libxinerama', 'alsa-lib',
  ].filter(name => !installed.has(name));
  if (packages.length) install('/usr/bin/pacman', ['-S', '--needed', '--noconfirm', ...packages]);
}
