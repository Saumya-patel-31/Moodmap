/**
 * serialBridge.js
 *
 * Optional hardware bridge. Reads ambient sensor data from an Arduino
 * over the Web Serial API.
 *
 * Expected Arduino serial output (one line per second):
 *   LUX,CO2,HUMIDITY\n
 *   Example: 320,820,55
 *
 * Usage:
 *   const bridge = new SerialBridge()
 *   const connected = await bridge.connect()  // triggers browser port picker
 *   const reading = bridge.getLatestReading() // { lux, co2, humidity }
 *   await bridge.disconnect()
 *
 * If Web Serial is unsupported or connection fails, all methods are
 * no-ops and getLatestReading() returns null — the app continues normally.
 */

export class SerialBridge {
  constructor() {
    this._port = null
    this._reader = null
    this._reading = false
    this._latest = null
  }

  isSupported() {
    return 'serial' in navigator
  }

  async connect() {
    if (!this.isSupported()) {
      console.warn('SerialBridge: Web Serial API not supported in this browser.')
      return false
    }

    try {
      this._port = await navigator.serial.requestPort()
      await this._port.open({ baudRate: 9600 })
      this._startReading()
      return true
    } catch (err) {
      console.warn('SerialBridge: Could not connect to serial port:', err.message)
      return false
    }
  }

  async disconnect() {
    this._reading = false
    try {
      if (this._reader) {
        await this._reader.cancel()
        this._reader = null
      }
      if (this._port) {
        await this._port.close()
        this._port = null
      }
    } catch (err) {
      console.warn('SerialBridge: Error during disconnect:', err.message)
    }
  }

  getLatestReading() {
    return this._latest
  }

  isConnected() {
    return this._port !== null && this._reading
  }

  // ── Private ───────────────────────────────────────────────────────

  async _startReading() {
    if (!this._port) return
    this._reading = true

    const decoder = new TextDecoderStream()
    this._port.readable.pipeTo(decoder.writable)

    const inputStream = decoder.readable
    this._reader = inputStream.getReader()

    let buffer = ''

    try {
      while (this._reading) {
        const { value, done } = await this._reader.read()
        if (done) break

        buffer += value

        // Process complete lines
        const lines = buffer.split('\n')
        buffer = lines.pop() // keep incomplete last line

        for (const line of lines) {
          this._parseLine(line.trim())
        }
      }
    } catch (err) {
      if (this._reading) {
        console.warn('SerialBridge: Read error:', err.message)
      }
    }
  }

  _parseLine(line) {
    if (!line) return

    const parts = line.split(',')
    if (parts.length < 2) return

    const lux      = parseFloat(parts[0])
    const co2      = parseFloat(parts[1])
    const humidity = parts.length >= 3 ? parseFloat(parts[2]) : null

    if (isNaN(lux) || isNaN(co2)) return

    this._latest = { lux, co2, humidity, timestamp: Date.now() }
  }
}
