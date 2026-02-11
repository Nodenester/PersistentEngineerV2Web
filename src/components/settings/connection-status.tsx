'use client'

import { useState } from 'react'
import { Loader2, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface ServiceStatus {
  name: string
  description: string
  testEndpoint?: string
}

const SERVICES: ServiceStatus[] = [
  { name: 'Redis', description: 'Event bus and agent state store' },
  { name: 'PostgreSQL', description: 'Persistent data storage' },
  { name: 'Docker', description: 'Container runtime for agents' },
]

interface ServiceState {
  status: 'unknown' | 'connected' | 'error'
  lastChecked: Date | null
  testing: boolean
}

export function ConnectionStatus() {
  const [states, setStates] = useState<Record<string, ServiceState>>(() =>
    Object.fromEntries(
      SERVICES.map((s) => [s.name, { status: 'unknown', lastChecked: null, testing: false }])
    )
  )

  async function testConnection(name: string) {
    setStates((prev) => ({
      ...prev,
      [name]: { ...prev[name], testing: true },
    }))

    try {
      const res = await fetch(`/api/health/${name.toLowerCase()}`, { method: 'GET' })
      setStates((prev) => ({
        ...prev,
        [name]: {
          status: res.ok ? 'connected' : 'error',
          lastChecked: new Date(),
          testing: false,
        },
      }))
    } catch {
      setStates((prev) => ({
        ...prev,
        [name]: {
          status: 'error',
          lastChecked: new Date(),
          testing: false,
        },
      }))
    }
  }

  return (
    <div className="space-y-3">
      {SERVICES.map((service) => {
        const state = states[service.name]
        return (
          <div
            key={service.name}
            className="flex items-center justify-between p-3 bg-zinc-900/50 border border-zinc-800 rounded-lg"
          >
            <div className="flex items-center gap-3">
              <span
                className={`size-2.5 rounded-full ${
                  state.status === 'connected'
                    ? 'bg-emerald-500'
                    : state.status === 'error'
                    ? 'bg-red-500'
                    : 'bg-zinc-600'
                }`}
              />
              <div>
                <p className="text-sm font-medium text-zinc-100">{service.name}</p>
                <p className="text-xs text-zinc-500">{service.description}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {state.lastChecked && (
                <span className="text-xs text-zinc-500">
                  {state.lastChecked.toLocaleTimeString()}
                </span>
              )}
              <Button
                variant="outline"
                size="xs"
                onClick={() => testConnection(service.name)}
                disabled={state.testing}
              >
                {state.testing ? (
                  <Loader2 className="size-3 animate-spin" />
                ) : (
                  <RefreshCw className="size-3" />
                )}
                Test
              </Button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
