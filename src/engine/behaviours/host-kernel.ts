/*
 * The Linux kernel of the simulated computer. "docker info", "uname" and the Kernel scene
 * all name this one, because every container uses the kernel of the computer it runs on.
 * The release is the one of the recorded "docker info"; the build text comes from
 * docs/real-output/20-uname.md.
 */
export const HOST_KERNEL = {
  name: 'Linux',
  release: '6.18.44-fc-v5796',
  version: '#1 SMP PREEMPT_DYNAMIC Tue Oct 27 00:24:11 UTC 2026',
  machine: 'x86_64',
} as const;
