/**
 * The phone: adb's status every two seconds, the phone chosen, its information and its packages.
 * A phone that appears is read at once; one that goes away is forgotten.
 */
import { computed, signal } from '@preact/signals';
import { api } from '../api';
import type { AppRow, DeviceEntry, DeviceInfo, Status } from '../api/types';
import { errorMessage } from '../lib/errors';
import { clearSelection, openPackage } from './ui';

export const status = signal<Status | null>(null);
export const statusError = signal<string | null>(null);
export const chosenSerial = signal<string | null>(null);
export const device = signal<DeviceInfo | null>(null);
export const packages = signal<AppRow[] | null>(null);
export const packagesError = signal<string | null>(null);
export const loadingPackages = signal(false);

export const devices = computed<DeviceEntry[]>(() => status.value?.devices ?? []);

/** The phone in use: the one chosen, else the first one that is ready, else the first one. */
export const current = computed<DeviceEntry | null>(() => {
  const list = devices.value;
  return list.find((d) => d.serial === chosenSerial.value) ?? list.find((d) => d.state === 'ready') ?? list[0] ?? null;
});

export const ready = computed(() => (current.value?.state === 'ready' ? current.value : null));

let loadedFor: string | null = null;
/** The last phone read, kept while it is away so its selection survives a loose cable. */
let lastPhone: string | null = null;

export async function loadPackages(): Promise<void> {
  const d = ready.value;
  if (!d) return;
  loadingPackages.value = true;
  try {
    const rows = await api.getPackages(d.serial);
    // Another phone may have come in while this one answered.
    if (loadedFor !== d.serial) return;
    packages.value = rows;
    packagesError.value = null;
  } catch (e) {
    if (loadedFor === d.serial) packagesError.value = errorMessage(e);
  } finally {
    if (loadedFor === d.serial || loadedFor === null) loadingPackages.value = false;
  }
}

async function loadDevice(serial: string): Promise<void> {
  loadedFor = serial;
  if (lastPhone !== serial) {
    // A selection made on one phone never carries over to another.
    clearSelection();
    openPackage.value = null;
    lastPhone = serial;
  }
  device.value = null;
  packages.value = null;
  packagesError.value = null;
  try {
    const info = await api.getDevice(serial);
    if (loadedFor !== serial) return;
    device.value = info;
    await loadPackages();
  } catch (e) {
    if (loadedFor === serial) packagesError.value = errorMessage(e);
  }
}

let asking: Promise<void> | null = null;

/** Asks for the status; a slow adb gets one question at a time, not one more every two seconds. */
export function refreshStatus(): Promise<void> {
  asking ??= askStatus().finally(() => (asking = null));
  return asking;
}

async function askStatus(): Promise<void> {
  try {
    status.value = await api.getStatus();
    statusError.value = null;
  } catch (e) {
    statusError.value = errorMessage(e);
    return;
  }
  followPhone();
}

/** Reads the phone in use when it is a new one, and forgets one that went away. */
function followPhone(): void {
  const d = ready.value;
  if (d && d.serial !== loadedFor) void loadDevice(d.serial);
  if (!d && loadedFor) {
    loadedFor = null;
    device.value = null;
    packages.value = null;
  }
}

export function choose(serial: string): void {
  chosenSerial.value = serial;
  followPhone();
}

let timer: ReturnType<typeof setInterval> | null = null;
export function startPolling(): void {
  if (timer) return;
  void refreshStatus();
  timer = setInterval(() => void refreshStatus(), 2000);
}
