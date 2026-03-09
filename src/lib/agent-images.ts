export interface BuiltInImage {
  name: string
  description: string
  tag: string
  features: string[]
  size: string
  isDefault: boolean
}

export const BUILT_IN_IMAGES: BuiltInImage[] = [
  {
    name: 'Ubuntu Full',
    description: 'Full dev environment - Node.js, .NET, Rust, Python, Chrome, VNC',
    tag: 'pe-v2-agent:latest',
    features: ['nodejs', 'dotnet', 'rust', 'python', 'chrome', 'vnc'],
    size: '~2.8GB',
    isDefault: true,
  },
  {
    name: 'Kali Linux',
    description: 'Security & pentesting tools - Nmap, Metasploit, Burp Suite, VNC',
    tag: 'pe-v2-agent:kali',
    features: ['kali', 'nmap', 'metasploit', 'burpsuite', 'vnc', 'python'],
    size: '~3.5GB',
    isDefault: false,
  },
  {
    name: 'Minimal',
    description: 'Lightweight - Node.js + Claude Code only, fastest startup',
    tag: 'pe-v2-agent:minimal',
    features: ['nodejs'],
    size: '~800MB',
    isDefault: false,
  },
]

export function getDefaultImage(): BuiltInImage {
  return BUILT_IN_IMAGES.find((i) => i.isDefault) || BUILT_IN_IMAGES[0]
}

export function getImageByTag(tag: string): BuiltInImage | undefined {
  return BUILT_IN_IMAGES.find((i) => i.tag === tag)
}
