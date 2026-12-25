import { beforeEach, expect, test, vi } from 'vitest';
import type { AppRow, DeviceEntry, Status } from '../api/types';

const api = vi.hoisted(() => ({
  getStatus: vi.fn(),
  getDevice: vi.fn(),
  getPackages: vi.fn(),
  getHistory: vi.fn(async () => []),
  onBatchProgress: vi.fn(async () => () => {}),
  apply: vi.fn(),
}));
vi.mock('../api', () => ({ api }));

import { openReview, review, closeReview, startBatch } from './batch';
import { choose, packages, refreshStatus } from './device';
import { selection, setSelected } from './ui';

const phone = (serial: string): DeviceEntry => ({ serial, state: 'ready', transport: 'usb', model: null, device: null, product: null });
const plug = (...serials: string[]) =>
  api.getStatus.mockResolvedValue({ devices: serials.map(phone) } as unknown as Status);
const rows = (name: string) => [{ name } as AppRow];
const settle = () => new Promise((r) => setTimeout(r, 0));

beforeEach(async () => {
  closeReview();
  api.apply.mockReset();
  api.getDevice.mockImplementation(async (serial: string) => ({ serial }));
  api.getPackages.mockImplementation(async (serial: string) => rows(`app.of.${serial}`));
  plug('a');
  await refreshStatus();
  choose('a');
  await settle();
});

test('a review made for one phone never runs on another', async () => {
  setSelected(['app.of.a'], true);
  openReview('remove', ['app.of.a']);
  plug('b');
  await refreshStatus();
  await settle();
  expect(review.value).toBeNull();
  expect(selection.value.size).toBe(0);
  await startBatch(['app.of.a']);
  expect(api.apply).not.toHaveBeenCalled();
});

test('a review stays open while its phone stays', async () => {
  openReview('remove', ['app.of.a']);
  await refreshStatus();
  expect(review.value?.serial).toBe('a');
});

test('a slow answer from the last phone does not replace the list of this one', async () => {
  let answer: (r: AppRow[]) => void = () => {};
  plug('a', 'b', 'c');
  await refreshStatus();
  api.getPackages.mockImplementation((serial: string) =>
    serial === 'b' ? new Promise<AppRow[]>((r) => (answer = r)) : Promise.resolve(rows(`app.of.${serial}`)),
  );
  choose('b');
  await settle();
  choose('c');
  await settle();
  answer(rows('app.of.b'));
  await settle();
  expect(packages.value?.[0]?.name).toBe('app.of.c');
});

test('a slow adb is asked once at a time', async () => {
  api.getStatus.mockClear();
  await Promise.all([refreshStatus(), refreshStatus(), refreshStatus()]);
  expect(api.getStatus).toHaveBeenCalledTimes(1);
});
