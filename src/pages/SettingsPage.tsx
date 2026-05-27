import { useEffect, useState, useCallback, useRef } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs'
import { Switch } from '../components/ui/switch'
import { Slider } from '../components/ui/slider'
import { useSettingsStore } from '../store/settingsStore'
import { useFavoritesStore } from '../store/favoritesStore'
import { 
  Mic, 
  Volume2, 
  HardDrive, 
  Trash2, 
  RefreshCw, 
  FolderOpen, 
  Plus, 
  X, 
  Keyboard, 
  HelpCircle, 
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Radio,
  Zap,
  Info,
  Settings,
  Download
} from 'lucide-react'
import { audioMixer } from '../services/audio/AudioMixer'
import { invoke } from '@tauri-apps/api/core'
import { toast } from 'sonner'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { motion, AnimatePresence } from 'framer-motion'

// ── Persistent uploads store (survives app close) ──
interface UploadedSound {
  id: string
  title: string
  fileName: string
  filePath: string
  size: number
  addedAt: number
}

interface UploadsStore {
  uploads: UploadedSound[]
}

const useUploadsStore = create<UploadsStore>()(
  persist(
    (set) => ({
      uploads: [],
    }),
    { name: 'sounddock-uploads' }
  )
)

function HotkeyRecorder({ 
  onRecord 
}: { 
  onRecord: (keys: string) => void 
}) {
  const [recording, setRecording] = useState(false)
  const [keys, setKeys] = useState<string[]>([])

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    e.preventDefault()
    e.stopPropagation()

    const newKeys: string[] = []
    if (e.ctrlKey) newKeys.push('Ctrl')
    if (e.shiftKey) newKeys.push('Shift')
    if (e.altKey) newKeys.push('Alt')
    
    const key = e.key.toUpperCase()
    if (!['CONTROL', 'SHIFT', 'ALT', 'META'].includes(key)) {
      const keyName = key === ' ' ? 'SPACE' : key
      if (!newKeys.includes(keyName)) newKeys.push(keyName)
    }

    setKeys(newKeys)
  }, [])

  const handleKeyUp = useCallback(() => {
    if (keys.length > 0) {
      onRecord(keys.join('+'))
      setRecording(false)
      setKeys([])
    }
  }, [keys, onRecord])

  useEffect(() => {
    if (recording) {
      window.addEventListener('keydown', handleKeyDown)
      window.addEventListener('keyup', handleKeyUp)
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [recording, handleKeyDown, handleKeyUp])

  return (
    <button
      onClick={() => setRecording(true)}
      className={`px-3 py-1.5 rounded-md text-xs font-mono transition-all ${
        recording 
          ? 'bg-accent text-white animate-pulse' 
          : 'bg-white/5 text-[#72767d] hover:bg-white/10 hover:text-white'
      }`}
    >
      {recording ? (keys.length > 0 ? keys.join(' + ') : 'Press Keys...') : 'Record Keys'}
    </button>
  )
}

interface AudioDevice {
  deviceId: string
  label: string
}

function MicVisualizer({ micDeviceId }: { micDeviceId: string }) {
  const [level, setLevel] = useState(0)
  const smoothedRef = useRef(0)
  const rafRef = useRef<number>(0)

  useEffect(() => {
    if (!micDeviceId) return

    let analyser: AnalyserNode | null = null
    let ctx: AudioContext | null = null
    let stream: MediaStream | null = null
    let active = true

    const setup = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            deviceId: micDeviceId !== 'default' ? { ideal: micDeviceId } : undefined,
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
        })

        if (!active) {
          stream.getTracks().forEach(t => t.stop())
          return
        }

        ctx = new AudioContext({ latencyHint: 'interactive' })
        const source = ctx.createMediaStreamSource(stream)
        analyser = ctx.createAnalyser()
        analyser.fftSize = 2048
        analyser.smoothingTimeConstant = 0.0
        source.connect(analyser)

        const buf = new Uint8Array(analyser.fftSize)
        const tick = () => {
          if (!active || !analyser) return
          analyser.getByteTimeDomainData(buf)
          let peak = 0
          for (let i = 0; i < buf.length; i++) {
            const v = Math.abs(buf[i] - 128) / 128
            if (v > peak) peak = v
          }
          smoothedRef.current = peak > smoothedRef.current
            ? peak * 0.9 + smoothedRef.current * 0.1
            : peak * 0.05 + smoothedRef.current * 0.95
          setLevel(smoothedRef.current)
          rafRef.current = requestAnimationFrame(tick)
        }
        rafRef.current = requestAnimationFrame(tick)
      } catch (err) {
        console.warn('[MicVisualizer] setup failed:', err)
      }
    }

    setup()

    return () => {
      active = false
      cancelAnimationFrame(rafRef.current)
      stream?.getTracks().forEach(t => t.stop())
      ctx?.close().catch(() => {})
    }
  }, [micDeviceId])

  return (
    <div className="flex items-center gap-2 mt-2 p-2.5 bg-[#0f1117]/80 rounded-md border border-white/5 shadow-inner">
      <div className="text-[10px] font-mono text-[#72767d] w-14 uppercase shrink-0">Live Mic Level:</div>
      <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden relative">
        <div
          className="h-full bg-[#57f287] rounded-full transition-none shadow-[0_0_8px_rgba(87,242,135,0.4)]"
          style={{ width: `${Math.min(100, level * 100 * 3)}%` }}
        />
      </div>
      <span className="text-[10px] font-mono text-[#57f287] w-6 text-right shrink-0">
        {Math.round(level * 100 * 3)}%
      </span>
    </div>
  )
}

function DeviceSelect({
  devices,
  value,
  onChange,
  loading,
}: {
  devices: AudioDevice[]
  value: string
  onChange: (id: string) => void
  loading: boolean
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={loading}
      className="w-full p-3 bg-[#0f1117] border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-accent/50 transition-all cursor-pointer disabled:opacity-50"
    >
      <option value="default">Default Device</option>
      {devices.map((d) => (
        <option key={d.deviceId} value={d.deviceId}>
          {d.label || `Device (${d.deviceId.slice(0, 8)}...)`}
        </option>
      ))}
    </select>
  )
}

export function SettingsPage() {
  const settings = useSettingsStore()
  const { favorites } = useFavoritesStore()
  const { uploads } = useUploadsStore()

  const [micDevices, setMicDevices] = useState<AudioDevice[]>([])
  const [outputDevices, setOutputDevices] = useState<AudioDevice[]>([])
  const [loadingDevices, setLoadingDevices] = useState(false)
  const [showAddHotkey, setShowAddHotkey] = useState(false)
  const [selectedSound, setSelectedSound] = useState<{ id: string, title: string } | null>(null)

  const allSounds = [
    ...favorites.map(f => ({ id: f.id, title: f.title })),
    ...uploads.map(u => ({ id: u.id, title: u.title }))
  ]

  const loadDevices = useCallback(async () => {
    setLoadingDevices(true)
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true })
      const all = await navigator.mediaDevices.enumerateDevices()
      setMicDevices(
        all
          .filter((d) => d.kind === 'audioinput')
          .map((d) => ({ deviceId: d.deviceId, label: d.label }))
      )
      setOutputDevices(
        all
          .filter((d) => d.kind === 'audiooutput')
          .map((d) => ({ deviceId: d.deviceId, label: d.label }))
      )
    } catch {
      setMicDevices([])
      setOutputDevices([])
    } finally {
      setLoadingDevices(false)
    }
  }, [])

  useEffect(() => {
    loadDevices()
  }, [loadDevices])

  const handleOpenFolder = async () => {
    try {
      await invoke('open_cache_folder')
    } catch (err) {
      console.error('Failed to open folder:', err)
      toast.error('Could not open cache folder')
    }
  }

  const containerVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.3, staggerChildren: 0.05 }
    }
  }

  const itemVariants = {
    hidden: { opacity: 0, x: -10 },
    visible: { opacity: 1, x: 0 }
  }

  return (
    <div className="h-full flex flex-col bg-[#0f1117]">
      <div className="px-8 py-6 border-b border-white/5 shrink-0 bg-gradient-to-r from-transparent to-white/[0.02]">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <h1 className="font-mono text-2xl font-bold text-white tracking-tight flex items-center gap-3">
            <div className="p-2 bg-accent/20 rounded-xl">
              <Settings className="size-5 text-accent" />
            </div>
            Settings
          </h1>
          <p className="text-sm text-[#72767d] mt-1 ml-12">System orchestration and audio configuration</p>
        </motion.div>
      </div>

      <div className="flex-1 p-8 overflow-y-auto custom-scrollbar">
        <Tabs defaultValue="audio" className="w-full max-w-4xl mx-auto">
          <TabsList className="mb-10 bg-[#161b27]/80 backdrop-blur-md border border-white/5 p-1.5 flex flex-wrap gap-1.5 h-auto rounded-2xl shadow-xl">
            <TabsTrigger value="audio" className="rounded-xl px-6 py-2.5 data-[state=active]:bg-accent data-[state=active]:shadow-glow-accent">Audio</TabsTrigger>
            <TabsTrigger value="playback" className="rounded-xl px-6 py-2.5 data-[state=active]:bg-accent">Playback</TabsTrigger>
            <TabsTrigger value="hotkeys" className="rounded-xl px-6 py-2.5 data-[state=active]:bg-accent">Hotkeys</TabsTrigger>
            <TabsTrigger value="cache" className="rounded-xl px-6 py-2.5 data-[state=active]:bg-accent">Cache</TabsTrigger>
            <TabsTrigger value="appearance" className="rounded-xl px-6 py-2.5 data-[state=active]:bg-accent">Appearance</TabsTrigger>
            <TabsTrigger value="help" className="rounded-xl px-6 py-2.5 data-[state=active]:bg-accent flex items-center gap-2">
              <HelpCircle className="size-4" />
              Help
            </TabsTrigger>
            <TabsTrigger value="advanced" className="rounded-xl px-6 py-2.5 data-[state=active]:bg-accent">Advanced</TabsTrigger>
          </TabsList>

          {/* ── HELP ── */}
          <TabsContent value="help">
            <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-8">
              <div className="grid gap-6">
                <section className="space-y-4">
                  <div className="flex items-center gap-3 text-white font-mono text-sm uppercase tracking-[0.2em] font-bold">
                    <div className="size-2 rounded-full bg-accent animate-pulse" />
                    Getting Started (Pro Setup)
                  </div>
                  
                  <div className="grid gap-4 md:grid-cols-2">
                    <motion.div variants={itemVariants} className="p-6 bg-[#161b27] border border-white/5 rounded-3xl hover:border-accent/30 transition-all group">
                      <div className="size-10 bg-accent/10 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                        <Download className="size-5 text-accent" />
                      </div>
                      <h4 className="text-white font-semibold mb-2">Step 1: Install VB-CABLE</h4>
                      <p className="text-xs text-[#72767d] leading-relaxed mb-4">
                        Download the driver from VB-Audio. Open the ZIP and run <b>VBCABLE_Setup_x64.exe</b> as Administrator. <b>Important: You must restart your PC</b> after installation for it to work.
                      </p>
                      <a 
                        href="https://vb-audio.com/Cable/" 
                        target="_blank" 
                        rel="noreferrer"
                        className="flex items-center gap-2 text-xs text-accent hover:underline font-medium"
                      >
                        Visit VB-Audio Website <ExternalLink className="size-3" />
                      </a>
                    </motion.div>

                    <motion.div variants={itemVariants} className="p-6 bg-[#161b27] border border-white/5 rounded-3xl hover:border-accent/30 transition-all group">
                      <div className="size-10 bg-[#57f287]/10 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                        <Mic className="size-5 text-[#57f287]" />
                      </div>
                      <h4 className="text-white font-semibold mb-2">Step 2: App Audio Settings</h4>
                      <p className="text-xs text-[#72767d] leading-relaxed">
                        In SoundDock Settings → Audio:<br/>
                        1. Select your <b>Real Mic</b> as Input.<br/>
                        2. Select your <b>Real Speakers</b> as Output.<br/>
                        3. Toggle <b>"Route to Virtual Mic"</b> to ON.
                      </p>
                    </motion.div>
                  </div>
                </section>

                <section className="space-y-4">
                  <div className="flex items-center gap-3 text-white font-mono text-sm uppercase tracking-[0.2em] font-bold">
                    <div className="size-2 rounded-full bg-[#5865f2]" />
                    Discord Configuration
                  </div>
                  <motion.div variants={itemVariants} className="p-6 bg-[#161b27] border border-white/5 rounded-3xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-8 opacity-5">
                      <Radio className="size-32" />
                    </div>
                    <div className="space-y-4 relative z-10">
                      <div className="flex items-start gap-4">
                        <div className="size-6 rounded-full bg-[#5865f2] text-white text-[10px] flex items-center justify-center shrink-0 mt-0.5">1</div>
                        <div>
                          <p className="text-sm text-white font-medium">Set Voice Input</p>
                          <p className="text-xs text-[#72767d] mt-1">Open Discord Settings → Voice & Video. Set <b>Input Device</b> to "CABLE Output (VB-Audio Virtual Cable)".</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-4">
                        <div className="size-6 rounded-full bg-[#5865f2] text-white text-[10px] flex items-center justify-center shrink-0 mt-0.5">2</div>
                        <div>
                          <p className="text-sm text-white font-medium">Disable Processing</p>
                          <p className="text-xs text-[#72767d] mt-1">For best soundboard quality, <b>disable</b> Echo Cancellation, Noise Suppression, and Automatic Gain Control in Discord.</p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </section>

                <div className="p-4 bg-[#fee75c]/10 border border-[#fee75c]/20 rounded-2xl flex gap-3">
                  <AlertTriangle className="size-5 text-[#fee75c] shrink-0" />
                  <p className="text-[11px] text-[#fee75c]/90 leading-relaxed italic">
                    <b>Tip:</b> If your teammates can hear you but you can't hear your own sounds, make sure your "Output Device" in SoundDock is set to your headphones/speakers, NOT the virtual cable.
                  </p>
                </div>
              </div>
            </motion.div>
          </TabsContent>

          {/* ── AUDIO ── */}
          <TabsContent value="audio">
            <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-8">
              <section className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-mono text-white/40 uppercase tracking-widest font-bold">Hardware Selection</h3>
                  <button onClick={loadDevices} className="text-[10px] font-mono text-accent hover:text-white transition-colors flex items-center gap-2 bg-accent/5 px-3 py-1 rounded-full border border-accent/10">
                    <RefreshCw className={`size-3 ${loadingDevices ? 'animate-spin' : ''}`} />
                    RESCAN DEVICES
                  </button>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                  <div className="p-6 bg-[#161b27] border border-white/5 rounded-3xl space-y-4">
                    <label className="flex items-center gap-2 text-xs font-bold text-[#72767d] uppercase tracking-wider">
                      <Mic className="size-3 text-accent" />
                      Primary Input (Mic)
                    </label>
                    <DeviceSelect
                      devices={micDevices}
                      value={settings.defaultMicDeviceId}
                      onChange={(id) => settings.updateSettings({ defaultMicDeviceId: id })}
                      loading={loadingDevices}
                    />
                    <MicVisualizer micDeviceId={settings.defaultMicDeviceId} />
                  </div>

                  <div className="p-6 bg-[#161b27] border border-white/5 rounded-3xl space-y-4">
                    <label className="flex items-center gap-2 text-xs font-bold text-[#72767d] uppercase tracking-wider">
                      <Volume2 className="size-3 text-accent" />
                      Primary Output (Local)
                    </label>
                    <DeviceSelect
                      devices={outputDevices}
                      value={settings.defaultOutputDeviceId}
                      onChange={(id) => settings.updateSettings({ defaultOutputDeviceId: id })}
                      loading={loadingDevices}
                    />
                  </div>
                </div>
              </section>

              <section className="space-y-6">
                <h3 className="text-xs font-mono text-white/40 uppercase tracking-widest font-bold">Signal Routing</h3>
                <div className={`relative p-8 rounded-3xl border transition-all duration-500 overflow-hidden ${
                  settings.routeToMic ? 'bg-accent/10 border-accent/30 shadow-[0_0_40px_rgba(88,101,242,0.1)]' : 'bg-[#161b27] border-white/5'
                }`}>
                  <div className="flex items-start justify-between relative z-10">
                    <div className="space-y-2 max-w-md">
                      <div className="flex items-center gap-3">
                        <div className={`size-2.5 rounded-full ${settings.routeToMic ? 'bg-[#57f287] animate-pulse shadow-[0_0_10px_#57f287]' : 'bg-white/10'}`} />
                        <h4 className="text-lg font-bold text-white tracking-tight">Route to Discord (VB-CABLE)</h4>
                      </div>
                      <p className="text-xs text-[#72767d] leading-relaxed">
                        Merge your microphone and soundboard into a single virtual stream. Perfect for voice chat and live streaming.
                      </p>
                    </div>
                    <Switch
                      checked={settings.routeToMic}
                      onCheckedChange={(checked) => settings.updateSettings({ routeToMic: checked })}
                      className="data-[state=checked]:bg-[#57f287]"
                    />
                  </div>
                  
                  {settings.routeToMic && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-8 pt-6 border-t border-white/5 grid grid-cols-2 gap-4 relative z-10">
                      <div className="bg-[#0f1117] p-4 rounded-2xl border border-white/5 flex items-center gap-3">
                        <div className="size-8 rounded-full bg-[#57f287]/10 flex items-center justify-center">
                          <CheckCircle2 className="size-4 text-[#57f287]" />
                        </div>
                        <div>
                          <p className="text-[10px] text-white/40 uppercase font-bold tracking-tighter leading-none">Mic Status</p>
                          <p className="text-xs text-white font-medium mt-1">Capturing Realtime</p>
                        </div>
                      </div>
                      <div className="bg-[#0f1117] p-4 rounded-2xl border border-white/5 flex items-center gap-3">
                        <div className="size-8 rounded-full bg-accent/10 flex items-center justify-center">
                          <Radio className="size-4 text-accent" />
                        </div>
                        <div>
                          <p className="text-[10px] text-white/40 uppercase font-bold tracking-tighter leading-none">Mix Bus</p>
                          <p className="text-xs text-white font-medium mt-1">VB-CABLE Active</p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </div>
              </section>

              <section className="space-y-6">
                <h3 className="text-xs font-mono text-white/40 uppercase tracking-widest font-bold">Master Gain Control</h3>
                <div className="grid gap-8 p-8 bg-[#161b27] border border-white/5 rounded-3xl shadow-2xl">
                  <div className="space-y-4">
                    <div className="flex justify-between items-end">
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-white/80 uppercase tracking-widest flex items-center gap-2">
                          <Volume2 className="size-3" />
                          System Output
                        </p>
                        <p className="text-[10px] text-[#72767d]">Your speakers / local volume</p>
                      </div>
                      <span className="font-mono text-sm font-bold text-accent">{Math.round(settings.masterVolume * 100)}%</span>
                    </div>
                    <Slider
                      value={[settings.masterVolume * 100]}
                      max={100}
                      step={1}
                      onValueChange={([v]) => settings.updateSettings({ masterVolume: v / 100 })}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-8">
                    <div className="space-y-4">
                      <div className="flex justify-between items-end">
                        <p className="text-[10px] font-bold text-white/40 uppercase tracking-tighter">Mic Pass-thru</p>
                        <span className="font-mono text-xs text-white/60">{Math.round(settings.micVolume * 100)}%</span>
                      </div>
                      <Slider
                        value={[settings.micVolume * 100]}
                        max={100}
                        step={1}
                        onValueChange={([v]) => settings.updateSettings({ micVolume: v / 100 })}
                      />
                    </div>
                    <div className="space-y-4">
                      <div className="flex justify-between items-end">
                        <p className="text-[10px] font-bold text-white/40 uppercase tracking-tighter">Sound Mix</p>
                        <span className="font-mono text-xs text-white/60">{Math.round(settings.soundboardVolume * 100)}%</span>
                      </div>
                      <Slider
                        value={[settings.soundboardVolume * 100]}
                        max={100}
                        step={1}
                        onValueChange={([v]) => settings.updateSettings({ soundboardVolume: v / 100 })}
                      />
                    </div>
                  </div>
                </div>
              </section>
            </motion.div>
          </TabsContent>

          {/* ── PLAYBACK ── */}
          <TabsContent value="playback">
            <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6">
              <section className="space-y-4">
                <h3 className="text-xs font-mono text-white/40 uppercase tracking-widest font-bold">Engine Behavior</h3>
                <div className="p-6 bg-[#161b27] border border-white/5 rounded-3xl flex items-center justify-between hover:border-white/10 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-accent/10 rounded-2xl">
                      <Zap className="size-5 text-accent" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white tracking-tight">Auto-Download Sounds</div>
                      <div className="text-[11px] text-[#72767d] mt-0.5 leading-relaxed">
                        Cache sounds locally on first play for zero-latency instant replay
                      </div>
                    </div>
                  </div>
                  <Switch
                    checked={settings.autoDownload}
                    onCheckedChange={(checked) => settings.updateSettings({ autoDownload: checked })}
                  />
                </div>
              </section>
            </motion.div>
          </TabsContent>

          {/* ── HOTKEYS ── */}
          <TabsContent value="hotkeys">
            <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-8">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-mono text-white/40 uppercase tracking-widest font-bold">Global Shortcuts</h3>
                  <p className="text-[11px] text-[#72767d] mt-1">Bind physical keys to trigger sound effects instantly</p>
                </div>
                <button
                  onClick={() => setShowAddHotkey(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-accent shadow-glow-accent text-white rounded-xl text-xs font-bold hover:scale-105 active:scale-95 transition-all"
                >
                  <Plus className="size-4" />
                  CREATE BINDING
                </button>
              </div>

              <AnimatePresence>
                {showAddHotkey && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95, y: -20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -20 }}
                    className="p-8 bg-[#0f1117] rounded-[2.5rem] border-2 border-accent/30 space-y-6 relative shadow-2xl overflow-hidden"
                  >
                    <div className="absolute top-0 right-0 p-8 opacity-5">
                      <Keyboard className="size-32" />
                    </div>
                    <button 
                      onClick={() => setShowAddHotkey(false)}
                      className="absolute top-4 right-4 p-2 text-[#72767d] hover:text-white hover:bg-white/5 rounded-full transition-all"
                    >
                      <X className="size-5" />
                    </button>
                    
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-accent rounded-xl shadow-glow-accent">
                        <Zap className="size-4 text-white" />
                      </div>
                      <h4 className="text-lg font-bold text-white tracking-tight">Configure New Trigger</h4>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-8 relative z-10">
                      <div className="space-y-3">
                        <label className="text-[10px] text-accent uppercase font-bold tracking-widest flex items-center gap-2">
                          <CheckCircle2 className="size-3" />
                          1. Select Sound
                        </label>
                        <select 
                          className="w-full p-4 bg-[#161b27] border border-white/10 rounded-2xl text-sm text-white outline-none focus:border-accent transition-all appearance-none cursor-pointer"
                          onChange={(e) => {
                            const s = allSounds.find(x => x.id === e.target.value)
                            if (s) setSelectedSound(s)
                          }}
                        >
                          <option value="">Search favorites & uploads...</option>
                          <optgroup label="Favorites">
                            {favorites.map(f => <option key={f.id} value={f.id}>{f.title}</option>)}
                          </optgroup>
                          <optgroup label="Uploads">
                            {uploads.map(u => <option key={u.id} value={u.id}>{u.title}</option>)}
                          </optgroup>
                        </select>
                      </div>
                      
                      <div className="space-y-3">
                        <label className="text-[10px] text-accent uppercase font-bold tracking-widest flex items-center gap-2">
                          <Keyboard className="size-3" />
                          2. Capture Keys
                        </label>
                        <div className="flex h-[52px]">
                          <HotkeyRecorder 
                            onRecord={(combo) => {
                              if (selectedSound) {
                                settings.bindHotkey(selectedSound.id, combo)
                                toast.success(`Bound ${combo} to ${selectedSound.title}`)
                                setShowAddHotkey(false)
                                setSelectedSound(null)
                              } else {
                                toast.error('Please select a sound first')
                              }
                            }} 
                          />
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="border border-white/5 rounded-[2rem] bg-[#161b27] overflow-hidden shadow-xl">
                <table className="w-full text-sm text-left">
                  <thead className="bg-white/[0.02] text-[#72767d] font-mono text-[10px] uppercase tracking-[0.2em] font-bold">
                    <tr>
                      <th className="px-8 py-5">Assigned Sound</th>
                      <th className="px-8 py-5">Hotkey Trigger</th>
                      <th className="px-8 py-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(settings.hotkeys).length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-8 py-12 text-center text-[#72767d]">
                          <div className="flex flex-col items-center gap-3">
                            <Info className="size-8 opacity-20" />
                            <p className="text-xs">No active bindings detected</p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      Object.entries(settings.hotkeys).map(([soundId, keyCombo]) => {
                        const sound = allSounds.find(s => s.id === soundId)
                        return (
                          <motion.tr 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            key={soundId} 
                            className="border-t border-white/5 hover:bg-white/[0.01] transition-colors group"
                          >
                            <td className="px-8 py-5">
                              <div className="flex items-center gap-3">
                                <div className="size-2 rounded-full bg-accent/40" />
                                <span className="text-white font-semibold tracking-tight">{sound?.title || 'Unknown Sound'}</span>
                              </div>
                            </td>
                            <td className="px-8 py-5">
                              <span className="px-3 py-1.5 bg-accent/10 text-accent border border-accent/20 rounded-lg font-mono text-[11px] font-bold shadow-[0_0_15px_rgba(88,101,242,0.1)] uppercase">
                                {keyCombo}
                              </span>
                            </td>
                            <td className="px-8 py-5 text-right">
                              <div className="flex items-center justify-end gap-3">
                                <HotkeyRecorder 
                                  onRecord={(newCombo) => {
                                    settings.bindHotkey(soundId, newCombo)
                                    toast.success(`Updated trigger: ${newCombo}`)
                                  }} 
                                />
                                <button
                                  onClick={() => settings.unbindHotkey(soundId)}
                                  className="p-2 text-[#ed4245] hover:bg-[#ed4245]/10 rounded-xl transition-all hover:scale-110 active:scale-90"
                                  title="Unbind Shortcut"
                                >
                                  <Trash2 className="size-4" />
                                </button>
                              </div>
                            </td>
                          </motion.tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </motion.div>
          </TabsContent>

          {/* ── CACHE ── */}
          <TabsContent value="cache">
            <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-8">
              <section className="space-y-4">
                <h3 className="text-xs font-mono text-white/40 uppercase tracking-widest font-bold">Storage Infrastructure</h3>
                <div className="flex items-center justify-between p-6 bg-[#161b27] border border-white/5 rounded-3xl hover:border-white/10 transition-all group">
                  <div className="flex items-center gap-5">
                    <div className="p-3 bg-white/5 rounded-2xl group-hover:bg-accent/10 transition-colors">
                      <HardDrive className="size-6 text-[#72767d] group-hover:text-accent" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white tracking-tight">Cache Repository</div>
                      <div className="text-[10px] text-[#72767d] mt-1 font-mono uppercase tracking-tighter opacity-60 font-bold">
                        %APPDATA%\SoundDock\cache
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={handleOpenFolder}
                    className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl text-[#72767d] hover:text-white transition-all hover:scale-105 active:scale-95"
                    title="Access Physical Folder"
                  >
                    <FolderOpen className="size-5" />
                  </button>
                </div>

                <div className="p-8 bg-[#161b27] border border-white/5 rounded-3xl space-y-6">
                  <div className="space-y-2">
                    <div className="flex justify-between items-end">
                      <label className="text-[10px] font-bold text-white/40 uppercase tracking-[0.2em]">Storage Allocation</label>
                      <span className="font-mono text-sm font-bold text-accent">{settings.maxCacheSizeMB} MB</span>
                    </div>
                    <Slider
                      value={[settings.maxCacheSizeMB]}
                      min={100}
                      max={2000}
                      step={100}
                      onValueChange={([v]) => settings.updateSettings({ maxCacheSizeMB: v })}
                    />
                    <div className="flex justify-between text-[9px] font-mono text-white/20 pt-1 uppercase font-bold tracking-tighter">
                      <span>Min: 100MB</span>
                      <span>Max: 2GB</span>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-[#ed4245]/5 text-[#ed4245] border border-[#ed4245]/10 rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-[#ed4245]/10 active:scale-[0.98] transition-all">
                      <Trash2 className="size-4" />
                      Wipe Metadata & Data
                    </button>
                  </div>
                </div>
              </section>
            </motion.div>
          </TabsContent>

          {/* ── APPEARANCE ── */}
          <TabsContent value="appearance">
            <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6">
              <section className="space-y-4">
                <h3 className="text-xs font-mono text-white/40 uppercase tracking-widest font-bold">UI Compositing</h3>
                <div className="grid gap-4">
                  <div className="p-6 bg-[#161b27] border border-white/5 rounded-3xl flex items-center justify-between">
                    <div>
                      <div className="text-sm font-bold text-white tracking-tight">Motion Graphics</div>
                      <div className="text-[11px] text-[#72767d] mt-0.5">Hardware accelerated transitions and waveform visuals</div>
                    </div>
                    <Switch
                      checked={settings.animationsEnabled}
                      onCheckedChange={(checked) => settings.updateSettings({ animationsEnabled: checked })}
                    />
                  </div>

                  <div className="p-6 bg-[#161b27] border border-white/5 rounded-3xl flex items-center justify-between">
                    <div>
                      <div className="text-sm font-bold text-white tracking-tight">Compact Grid Matrix</div>
                      <div className="text-[11px] text-[#72767d] mt-0.5">High-density layout for massive soundboards</div>
                    </div>
                    <Switch
                      checked={settings.compactMode}
                      onCheckedChange={(checked) => settings.updateSettings({ compactMode: checked })}
                    />
                  </div>
                </div>
              </section>
            </motion.div>
          </TabsContent>

          {/* ── ADVANCED ── */}
          <TabsContent value="advanced">
            <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-8">
              <section className="space-y-4">
                <h3 className="text-xs font-mono text-white/40 uppercase tracking-widest font-bold">Runtime Lifecycle</h3>
                <div className="p-6 bg-[#161b27] border border-white/5 rounded-3xl flex items-center justify-between">
                  <div>
                    <div className="text-sm font-bold text-white tracking-tight">System Tray Initiation</div>
                    <div className="text-[11px] text-[#72767d] mt-0.5">Launch SoundDock silently in the background</div>
                  </div>
                  <Switch
                    checked={settings.startMinimized}
                    onCheckedChange={(checked) => settings.updateSettings({ startMinimized: checked })}
                  />
                </div>
              </section>

              <section className="space-y-4">
                <h3 className="text-xs font-mono text-white/40 uppercase tracking-widest font-bold">System Maintenance</h3>
                <div className="p-8 bg-[#ed4245]/5 border border-[#ed4245]/10 rounded-[2.5rem] space-y-4">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="size-5 text-[#ed4245]" />
                    <h4 className="text-sm font-bold text-white uppercase tracking-tight">Emergency Reset</h4>
                  </div>
                  <p className="text-[11px] text-[#72767d] leading-relaxed max-w-sm">
                    Reverts all system preferences, hotkeys, and configurations to factory defaults. Your sounds remain on disk but will need to be re-indexed.
                  </p>
                  <button className="flex items-center gap-2 px-6 py-3 bg-[#ed4245] text-white rounded-xl text-[10px] font-bold uppercase tracking-[0.2em] shadow-[0_0_20px_rgba(237,66,69,0.3)] hover:scale-105 active:scale-95 transition-all">
                    <RefreshCw className="size-3" />
                    EXECUTE HARD RESET
                  </button>
                </div>
              </section>
            </motion.div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
