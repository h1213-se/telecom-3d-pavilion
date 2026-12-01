/**
 * 柔和科技展厅背景音乐：WebAudio 实时合成，无外部音频资源。
 * 明亮 add9 / maj7 和弦缓慢轮换，配以克制的五声音阶短句；
 * 正弦与轻三角音色、柔和滤波和短混响构成舒适、非提示音式的氛围。
 */
import { MUSIC_VOLUME } from '../systems/settings'

type AudioCtor = typeof AudioContext
interface Chord { label: string; tones: [number, number, number, number] }
interface Voice { group: GainNode; oscillators: OscillatorNode[] }
const CHORDS: Chord[] = [
  { label: 'Dadd9', tones: [146.83, 220, 293.66, 329.63] },
  { label: 'Amaj7', tones: [110, 164.81, 220, 261.63] },
  { label: 'F#m7', tones: [92.5, 138.59, 185, 220] },
  { label: 'Esus2', tones: [82.41, 123.47, 164.81, 185] },
]
const MELODY = [587.33, 659.25, 739.99, 659.25, 493.88, 554.37, 659.25, 554.37, 440, 493.88, 554.37, 493.88, 369.99, 440, 493.88, 440]
const HOLD_MS = 9000
const CROSSFADE = 2.6
const TONE_LEVELS = [0.18, 0.14, 0.105, 0.085]

class AmbientMusicEngine {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private bus: GainNode | null = null
  private filter: BiquadFilterNode | null = null
  private current: Voice | null = null
  private voices = new Set<Voice>()
  private sources: AudioScheduledSourceNode[] = []
  private timers = new Set<number>()
  private startPromise: Promise<void> | null = null
  private started = false
  private muted = false
  private travel = false
  private disposed = false
  private chordIndex = 0
  private melodyIndex = 0
  get isStarted(): boolean { return this.started }
  get isPlaying(): boolean { return this.started && !this.muted && this.ctx?.state === 'running' }
  get isTravelling(): boolean { return this.travel }

  /** 必须由真实用户手势调用；并发手势共享同一创建/恢复流程。 */
  ensureStarted(): Promise<void> {
    if (this.disposed || typeof window === 'undefined') return Promise.resolve()
    if (this.startPromise) return this.startPromise
    this.startPromise = this.startFromGesture().finally(() => { this.startPromise = null })
    return this.startPromise
  }
  private async startFromGesture(): Promise<void> {
    if (this.started) {
      if (this.ctx?.state === 'suspended') {
        try { await this.ctx.resume() } catch { /* 下次用户手势重试 */ }
      }
      return
    }
    const Ctor: AudioCtor | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext
    if (!Ctor) return
    const ctx = new Ctor()
    this.ctx = ctx
    try {
      this.buildGraph(ctx)
      this.started = true
      if (ctx.state === 'suspended') await ctx.resume()
      if (this.disposed) return
      this.fadeTo(this.muted ? 0 : this.targetVolume(), 1.8)
      this.chordIndex = 0
      this.current = this.spawnChord(CHORDS[0])
      if (this.current) this.rampIn(this.current)
      this.scheduleChord()
      this.scheduleMelody(3800)
    } catch (error) {
      this.dispose()
      console.warn('Ambient audio could not start', error)
    }
  }
  setMuted(muted: boolean): void {
    this.muted = muted
    if (this.started) this.fadeTo(muted ? 0 : this.targetVolume(), 0.35)
  }
  setTravelMode(active: boolean): void {
    this.travel = active
    const ctx = this.ctx
    if (!ctx || !this.started) return
    const now = ctx.currentTime
    if (this.filter) {
      this.filter.frequency.cancelScheduledValues(now)
      this.filter.frequency.setTargetAtTime(active ? 1750 : 1050, now, active ? 0.5 : 1)
    }
    if (!this.muted) this.fadeTo(this.targetVolume(), active ? 0.6 : 1.1)
  }
  private targetVolume(): number { return MUSIC_VOLUME * (this.travel ? 0.68 : 1) }
  private fadeTo(value: number, time: number): void {
    if (!this.ctx || !this.master) return
    const now = this.ctx.currentTime
    this.master.gain.cancelScheduledValues(now)
    this.master.gain.setTargetAtTime(value, now, Math.max(0.05, time))
  }
  private buildGraph(ctx: AudioContext): void {
    const master = ctx.createGain()
    master.gain.value = 0.0001
    master.connect(ctx.destination)
    this.master = master
    const bus = ctx.createGain()
    this.bus = bus
    const dry = ctx.createGain(); dry.gain.value = 0.82; bus.connect(dry); dry.connect(master)
    const convolver = ctx.createConvolver()
    convolver.buffer = this.makeImpulse(ctx, 1.7)
    const wet = ctx.createGain(); wet.gain.value = 0.19
    bus.connect(convolver); convolver.connect(wet); wet.connect(master)
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'; filter.frequency.value = this.travel ? 1750 : 1050; filter.Q.value = 0.55
    const highpass = ctx.createBiquadFilter(); highpass.type = 'highpass'; highpass.frequency.value = 48
    filter.connect(highpass); highpass.connect(bus); this.filter = filter
    const lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 0.035
    const depth = ctx.createGain(); depth.gain.value = 95
    lfo.connect(depth); depth.connect(filter.frequency); lfo.start(); this.sources.push(lfo)
  }
  private makeImpulse(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds)
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const data = buffer.getChannelData(c)
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3.2)
    }
    return buffer
  }
  private spawnChord(chord: Chord): Voice | null {
    const ctx = this.ctx
    if (!ctx || !this.filter) return null
    const group = ctx.createGain(); group.gain.value = 0.0001; group.connect(this.filter)
    const oscillators: OscillatorNode[] = []
    chord.tones.forEach((freq, i) => {
      const tri = ctx.createOscillator(); tri.type = 'triangle'; tri.frequency.value = freq; tri.detune.value = -3
      const tg = ctx.createGain(); tg.gain.value = TONE_LEVELS[i] * 0.36
      tri.connect(tg); tg.connect(group); tri.start(); oscillators.push(tri)
      const sine = ctx.createOscillator(); sine.type = 'sine'; sine.frequency.value = freq; sine.detune.value = 3
      const sg = ctx.createGain(); sg.gain.value = TONE_LEVELS[i]
      sine.connect(sg); sg.connect(group); sine.start(); oscillators.push(sine)
    })
    const voice = { group, oscillators }; this.voices.add(voice); return voice
  }
  private rampIn(voice: Voice): void {
    if (!this.ctx) return
    const now = this.ctx.currentTime
    voice.group.gain.cancelScheduledValues(now); voice.group.gain.setValueAtTime(0.0001, now)
    voice.group.gain.linearRampToValueAtTime(1, now + CROSSFADE)
  }
  private crossfade(chord: Chord): void {
    const ctx = this.ctx, next = this.spawnChord(chord)
    if (!ctx || !next) return
    this.rampIn(next)
    const old = this.current
    if (old) {
      const now = ctx.currentTime
      old.group.gain.cancelScheduledValues(now)
      old.group.gain.setValueAtTime(Math.max(0.0001, old.group.gain.value), now)
      old.group.gain.linearRampToValueAtTime(0.0001, now + CROSSFADE)
      this.later(() => this.disposeVoice(old), (CROSSFADE + 0.2) * 1000)
    }
    this.current = next
  }
  private disposeVoice(voice: Voice): void {
    this.voices.delete(voice)
    for (const osc of voice.oscillators) { try { osc.stop() } catch { /* 已停止 */ }; osc.disconnect() }
    voice.group.disconnect()
  }
  private later(fn: () => void, ms: number): void {
    const id = window.setTimeout(() => { this.timers.delete(id); if (!this.disposed) fn() }, ms)
    this.timers.add(id)
  }
  private scheduleChord(): void {
    this.later(() => {
      this.chordIndex = (this.chordIndex + 1) % CHORDS.length
      this.crossfade(CHORDS[this.chordIndex])
      this.scheduleChord()
    }, HOLD_MS)
  }
  private scheduleMelody(delay = 6200): void {
    this.later(() => {
      if (!this.muted) this.playMelodyNote()
      this.melodyIndex = (this.melodyIndex + 1) % MELODY.length
      this.scheduleMelody(this.melodyIndex % 4 === 0 ? 4200 : 1450)
    }, delay)
  }
  private playMelodyNote(): void {
    const ctx = this.ctx, bus = this.bus
    if (!ctx || !bus || ctx.state !== 'running') return
    const now = ctx.currentTime + 0.025
    const osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = MELODY[this.melodyIndex]
    const gain = ctx.createGain(); gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.027, now + 0.055)
    gain.gain.setTargetAtTime(0.0001, now + 0.055, 0.48)
    osc.connect(gain); gain.connect(bus); osc.start(now); osc.stop(now + 2.3)
  }
  dispose(): void {
    this.disposed = true
    for (const id of this.timers) window.clearTimeout(id)
    this.timers.clear()
    for (const source of this.sources) { try { source.stop() } catch { /* already stopped */ } }
    for (const voice of [...this.voices]) this.disposeVoice(voice)
    this.sources = []; this.current = null; this.started = false
    const ctx = this.ctx; this.ctx = null; this.master = null; this.bus = null; this.filter = null
    if (ctx) void ctx.close().catch(() => undefined)
  }
}
let singleton: AmbientMusicEngine | null = null
/** 全局单例，React 重渲染不会创建重复 AudioContext。 */
export function getAmbientMusic(): AmbientMusicEngine {
  if (!singleton) singleton = new AmbientMusicEngine()
  return singleton
}
