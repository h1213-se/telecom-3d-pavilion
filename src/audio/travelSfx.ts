/**
 * 时空穿梭音效（Web Audio 实时合成，不引入任何音频文件）
 * ------------------------------------------------------------
 * playGateEnter()  上行扫频 + 噪声气流 + 金属泛音，配合镜头被吸入门的动作；
 * playGateArrive() 低频落地冲击 + 高频余韵，模拟"穿出隧道、落在展厅入口"。
 * 两者都在用户手势（按 E）内触发，符合浏览器自动播放策略。
 * 复用单一 AudioContext，避免重复创建造成资源泄漏。
 */

let sharedCtx: AudioContext | null = null

type AudioCtor = typeof AudioContext

function getCtx(): AudioContext | null {
  if (sharedCtx && sharedCtx.state !== 'closed') return sharedCtx
  const Ctor: AudioCtor | undefined =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext
  if (!Ctor) return null
  sharedCtx = new Ctor()
  return sharedCtx
}

/** 程序化噪声缓冲（用于气流声） */
function noiseBuffer(ctx: AudioContext, seconds = 2.4): AudioBuffer {
  const rate = ctx.sampleRate
  const length = Math.max(1, Math.floor(rate * seconds))
  const buffer = ctx.createBuffer(1, length, rate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1
  }
  return buffer
}

/** 进入时空门前：约 2 秒的上行扫频与气流 */
export function playGateEnter(): void {
  const ctx = getCtx()
  if (!ctx) return
  if (ctx.state === 'suspended') void ctx.resume()

  const now = ctx.currentTime + 0.02
  const master = ctx.createGain()
  master.gain.value = 0.0
  master.gain.setValueAtTime(0.0001, now)
  master.gain.linearRampToValueAtTime(0.28, now + 0.35)
  master.gain.setValueAtTime(0.28, now + 1.5)
  master.gain.exponentialRampToValueAtTime(0.0001, now + 2.5)
  master.connect(ctx.destination)

  // 1) 上行扫频：两个八度以上的锯齿 + 正弦，营造被"吸走"的上扬感
  const sweep = ctx.createOscillator()
  sweep.type = 'sawtooth'
  sweep.frequency.setValueAtTime(140, now)
  sweep.frequency.exponentialRampToValueAtTime(1860, now + 1.9)
  const sweepFilter = ctx.createBiquadFilter()
  sweepFilter.type = 'bandpass'
  sweepFilter.Q.value = 3.2
  sweepFilter.frequency.setValueAtTime(320, now)
  sweepFilter.frequency.exponentialRampToValueAtTime(3600, now + 1.9)
  const sweepGain = ctx.createGain()
  sweepGain.gain.value = 0.22
  sweep.connect(sweepFilter)
  sweepFilter.connect(sweepGain)
  sweepGain.connect(master)
  sweep.start(now)
  sweep.stop(now + 2.5)

  const overtone = ctx.createOscillator()
  overtone.type = 'sine'
  overtone.frequency.setValueAtTime(330, now)
  overtone.frequency.exponentialRampToValueAtTime(2640, now + 1.9)
  const overtoneGain = ctx.createGain()
  overtoneGain.gain.value = 0.1
  overtone.connect(overtoneGain)
  overtoneGain.connect(master)
  overtone.start(now)
  overtone.stop(now + 2.4)

  // 2) 气流噪声：带通扫过，模拟穿过光幕时的风声
  const noise = ctx.createBufferSource()
  noise.buffer = noiseBuffer(ctx, 2.6)
  const noiseFilter = ctx.createBiquadFilter()
  noiseFilter.type = 'bandpass'
  noiseFilter.Q.value = 1.1
  noiseFilter.frequency.setValueAtTime(700, now)
  noiseFilter.frequency.exponentialRampToValueAtTime(4200, now + 1.8)
  const noiseGain = ctx.createGain()
  noiseGain.gain.value = 0
  noiseGain.gain.setValueAtTime(0.0001, now + 0.2)
  noiseGain.gain.linearRampToValueAtTime(0.16, now + 1.2)
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4)
  noise.connect(noiseFilter)
  noiseFilter.connect(noiseGain)
  noiseGain.connect(master)
  noise.start(now)
  noise.stop(now + 2.5)
}

/** 抵达第二展厅（或返程抵达）落地音 */
export function playGateArrive(): void {
  const ctx = getCtx()
  if (!ctx) return
  if (ctx.state === 'suspended') void ctx.resume()

  const now = ctx.currentTime + 0.01
  const master = ctx.createGain()
  master.gain.value = 0.22
  master.connect(ctx.destination)

  // 低频落地
  const boom = ctx.createOscillator()
  boom.type = 'sine'
  boom.frequency.setValueAtTime(150, now)
  boom.frequency.exponentialRampToValueAtTime(48, now + 0.9)
  const boomGain = ctx.createGain()
  boomGain.gain.setValueAtTime(0.0001, now)
  boomGain.gain.linearRampToValueAtTime(0.5, now + 0.05)
  boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.3)
  boom.connect(boomGain)
  boomGain.connect(master)
  boom.start(now)
  boom.stop(now + 1.4)

  // 高频余韵（两声清音，提示"已抵达"）
  const notes = [880, 1318.5]
  notes.forEach((freq, index) => {
    const at = now + 0.06 + index * 0.16
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.value = freq
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.linearRampToValueAtTime(0.18, at + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 1.6)
    osc.connect(gain)
    gain.connect(master)
    osc.start(at)
    osc.stop(at + 1.7)
  })
}
