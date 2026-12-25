import { constants } from 'node:fs'
import { expect, test, vi } from 'vitest'
import { readOwnerReference } from '../src/server/personal.ts'
import { ownerFixture } from './wav.ts'

// Both the home directory and all file operations are stubs, even on the success path.
const fs = vi.hoisted(() => ({
  lstatSync: vi.fn(), openSync: vi.fn(), fstatSync: vi.fn(), readSync: vi.fn(), closeSync: vi.fn(),
}))
vi.mock('node:os', () => ({ homedir: () => '/synthetic-home' }))
vi.mock('node:fs', async original => ({ ...await original<typeof import('node:fs')>(), ...fs }))

test('only a bounded, unlinked, owner-private WAV path is read and the descriptor always closes', () => {
  const data = ownerFixture()
  const uid = process.getuid?.()
  const folder = { uid, mode: 0o700, isDirectory: () => true }
  const file = { uid, mode: 0o600, isFile: () => true, nlink: 1, size: data.length }
  for (const change of [{uid:-1}, {mode:0o750}, {isDirectory:() => false}]) {
    fs.lstatSync.mockReturnValue({ ...folder, ...change })
    expect(() => readOwnerReference()).toThrow()
  }
  expect(fs.openSync).not.toHaveBeenCalled()
  fs.lstatSync.mockReturnValue(folder)
  fs.openSync.mockReturnValue(17)
  for (const change of [{uid:-1}, {mode:0o644}, {nlink:2}, {isFile:() => false}, {size:1_500_001}]) {
    fs.fstatSync.mockReturnValue({ ...file, ...change })
    expect(() => readOwnerReference()).toThrow()
  }
  expect(fs.readSync).not.toHaveBeenCalled()
  expect(fs.closeSync).toHaveBeenCalledTimes(5)
  fs.fstatSync.mockReturnValue(file)
  fs.readSync.mockImplementationOnce((_: number, buffer: Buffer) => data.copy(buffer) - 1)
  expect(() => readOwnerReference()).toThrow()
  expect(fs.readSync.mock.calls[0]![1].every((byte: number) => byte === 0)).toBe(true)
  fs.readSync.mockImplementation((_: number, buffer: Buffer) => data.copy(buffer))
  expect(readOwnerReference().equals(data)).toBe(true)
  expect(fs.openSync).toHaveBeenLastCalledWith('/synthetic-home/.wapas/owner.wav',
    constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  expect(fs.closeSync).toHaveBeenCalledTimes(7)
})
