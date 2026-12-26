/**
 * Global API Configuration for Dhun
 *
 * In production, automatically routes to Vercel Serverless Edge API (same-origin relative '').
 * In local dev, routes to 'http://localhost:8000'.
 * Supports custom VITE_API_URL if configured.
 */
const envUrl = (import.meta.env.VITE_API_URL || '').trim();
const isCapacitorNative = typeof window !== 'undefined' && Boolean(window.Capacitor?.isNativePlatform?.());
const DEFAULT_NATIVE_API = 'https://dhun-app.onrender.com';

export const API_BASE = (
  envUrl
    ? envUrl
    : (isCapacitorNative ? DEFAULT_NATIVE_API : (import.meta.env.PROD ? '' : 'http://localhost:8000'))
).replace(/\/+$/, '');
