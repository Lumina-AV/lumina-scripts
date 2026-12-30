// A zip, the same bytes each time for the same files: its times are fixed.
import { deflateRawSync, crc32 } from 'node:zlib'

/** `files`: [{ name, data }]. */
export function zip(files) {
  const parts = []
  const central = []
  let at = 0
  for (const { name, data } of files) {
    const n = Buffer.from(name)
    const packed = deflateRawSync(data, { level: 9 })
    const [method, body] = packed.length < data.length ? [8, packed] : [0, data]
    // From "version needed" to "extra length", in both headers. 1 January 2000; names in UTF-8.
    const about = Buffer.alloc(26)
    about.writeUInt16LE(20, 0)
    about.writeUInt16LE(0x0800, 2)
    about.writeUInt16LE(method, 4)
    about.writeUInt16LE((20 << 9) | (1 << 5) | 1, 8)
    about.writeUInt32LE(crc32(data), 10)
    about.writeUInt32LE(body.length, 14)
    about.writeUInt32LE(data.length, 18)
    about.writeUInt16LE(n.length, 22)
    parts.push(Buffer.from('PK\x03\x04', 'latin1'), about, n, body)
    const end = Buffer.alloc(14)
    end.writeUInt32LE(at, 10)
    central.push(Buffer.from('PK\x01\x02\x14\x00', 'latin1'), about, end, n)
    at += 30 + n.length + body.length
  }
  const dir = Buffer.concat(central)
  const tail = Buffer.alloc(22)
  tail.write('PK\x05\x06', 0, 'latin1')
  tail.writeUInt16LE(files.length, 8)
  tail.writeUInt16LE(files.length, 10)
  tail.writeUInt32LE(dir.length, 12)
  tail.writeUInt32LE(at, 16)
  return Buffer.concat([...parts, dir, tail])
}
