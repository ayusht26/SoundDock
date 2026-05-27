import { useEffect, useRef, useState, useCallback } from 'react'
import { Search, Mic, Volume2, X, ChevronDown, Volume } from 'lucide-react'
import { useSearch } from '../../hooks/useSearch'
import { useUIStore } from '../../store/uiStore'
import { useSettingsStore } from '../../store/settingsStore'
import { clsx } from 'clsx'

interface AudioDevice {
  deviceId: string
  label: string
  kind: MediaDeviceKind
}

function DevicePicker({
  devices,
  selectedId,
  onSelect,
  icon: Icon,
  placeholder,
}: {
  devices: AudioDevice[]
  selectedId: string
  onSelect: (id: string, label: string) => void
  icon: React.ComponentType<{ className?: string }>
  placeholder: string
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const selected = devices.find((d) => d.deviceId === selectedId)
  const label = selected?.label || placeholder

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className={clsx(
          'flex items-center gap-2 bg-[#1e2535] border rounded-md px-3 py-1.5 text-xs transition-all',
          open
            ? 'border-accent/50 text-white'
            : 'border-white/5 text-white hover:border-white/15'
        )}
      >
        <Icon className="size-3.5 text-muted shrink-0" />
        <span className="max-w-[100px] truncate">{label}</span>
        <ChevronDown
          className={clsx(
            'size-3 text-muted transition-transform',
            open && 'rotate-180'
          )}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1 z-50 min-w-[200px] bg-[#1e2535] border border-white/10 rounded-lg shadow-2xl py-1 overflow-hidden">
          {devices.length === 0 ? (
            <div className="px-3 py-2 text-xs text-muted">No devices found</div>
          ) : (
            devices.map((device) => (
              <button
                key={device.deviceId}
                onClick={() => {
                  onSelect(device.deviceId, device.label)
                  setOpen(false)
                }}
                className={clsx(
                  'w-full text-left px-3 py-2 text-xs transition-colors flex items-center gap-2',
                  device.deviceId === selectedId
                    ? 'text-accent bg-accent/10'
                    : 'text-white hover:bg-white/5'
                )}
              >
                <div
                  className={clsx(
                    'w-1.5 h-1.5 rounded-full shrink-0',
                    device.deviceId === selectedId ? 'bg-accent' : 'bg-transparent'
                  )}
                />
                <span className="truncate">{device.label || `Device ${device.deviceId.slice(0, 8)}`}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}

export function TopBar() {
  const { query, onChange } = useSearch()
  const { toggleSidebar } = useUIStore()
  const { defaultMicDeviceId, defaultOutputDeviceId, updateSettings } = useSettingsStore()

  const [micDevices, setMicDevices] = useState<AudioDevice[]>([])
  const [outputDevices, setOutputDevices] = useState<AudioDevice[]>([])
  const [permissionGranted, setPermissionGranted] = useState(false)

  const loadDevices = useCallback(async () => {
    try {
      // Request permission to get labelled devices
      if (!permissionGranted) {
        await navigator.mediaDevices.getUserMedia({ audio: true })
        setPermissionGranted(true)
      }
      const all = await navigator.mediaDevices.enumerateDevices()
      const mics = all
        .filter((d) => d.kind === 'audioinput')
        .map((d) => ({ deviceId: d.deviceId, label: d.label || 'Microphone', kind: d.kind }))
      const outputs = all
        .filter((d) => d.kind === 'audiooutput')
        .map((d) => ({ deviceId: d.deviceId, label: d.label || 'Speaker', kind: d.kind }))

      // Add default fallback
      const micList: AudioDevice[] =
        mics.length > 0
          ? mics
          : [{ deviceId: 'default', label: 'Default Microphone', kind: 'audioinput' }]
      const outList: AudioDevice[] =
        outputs.length > 0
          ? outputs
          : [{ deviceId: 'default', label: 'Default Speakers', kind: 'audiooutput' }]

      setMicDevices(micList)
      setOutputDevices(outList)

      // Set defaults if not set yet
      if (defaultMicDeviceId === 'default' && micList[0]) {
        updateSettings({ defaultMicDeviceId: micList[0].deviceId })
      }
      if (defaultOutputDeviceId === 'default' && outList[0]) {
        updateSettings({ defaultOutputDeviceId: outList[0].deviceId })
      }
    } catch {
      // Permission denied — use placeholder entries
      setMicDevices([{ deviceId: 'default', label: 'Default Microphone', kind: 'audioinput' }])
      setOutputDevices([{ deviceId: 'default', label: 'Default Speakers', kind: 'audiooutput' }])
    }
  }, [permissionGranted, defaultMicDeviceId, defaultOutputDeviceId, updateSettings])

  useEffect(() => {
    loadDevices()
    navigator.mediaDevices.addEventListener('devicechange', loadDevices)
    return () => navigator.mediaDevices.removeEventListener('devicechange', loadDevices)
  }, [])

  return (
    <header className="h-14 bg-[#161b27] border-b border-white/5 flex items-center justify-between px-4 shrink-0">
      <div className="flex items-center gap-4 flex-1">
        <button
          onClick={toggleSidebar}
          className="text-muted hover:text-white p-1.5 rounded-md hover:bg-white/5 transition-colors"
          title="Toggle sidebar"
        >
          <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
        <div className="relative w-full max-w-md group">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="size-4 text-muted group-focus-within:text-accent transition-colors" />
          </div>
          <input
            type="text"
            placeholder="Search sounds..."
            value={query}
            onChange={(e) => onChange(e.target.value)}
            className="w-full bg-[#1e2535] border border-white/5 rounded-lg py-2 pl-9 pr-10 text-sm text-white placeholder:text-[#72767d] focus:outline-none focus:border-accent/50 transition-all"
          />
          {query && (
            <button
              onClick={() => onChange('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-muted hover:text-white"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 ml-4">
        <DevicePicker
          devices={micDevices}
          selectedId={defaultMicDeviceId}
          onSelect={(id) => updateSettings({ defaultMicDeviceId: id })}
          icon={Mic}
          placeholder="Microphone"
        />
        <DevicePicker
          devices={outputDevices}
          selectedId={defaultOutputDeviceId}
          onSelect={(id) => updateSettings({ defaultOutputDeviceId: id })}
          icon={Volume2}
          placeholder="Speakers"
        />
      </div>
    </header>
  )
}
