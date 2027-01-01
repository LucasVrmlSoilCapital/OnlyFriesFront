// ==UserScript==
// @name         Fritzy – préremplir le panier
// @namespace    https://app.fritzy.be/
// @version      1.0
// @description  Puts a cart in localStorage when the URL holds ?prefill=<Base64>.
// @author       Vous
// @match        https://app.fritzy.be/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function () {
  /** The exact key Fritzy uses to store the cart. */
  const STORAGE_KEY = 'bags';

  /* ---------- 1. Read ?prefill=<payload> from the URL ---------- */
  const params = new URLSearchParams(location.search);
  const raw    = params.get('prefill');
  if (!raw) return;                       // No payload: nothing to do

  /* ---------- 2. Decode Base64 into a JS object ---------- */
  let orderObj;
  try {
    orderObj = JSON.parse(atob(raw));
  } catch (e) {
    console.error('[Fritzy Prefill] Invalid payload:', e);
    return;
  }

  /* ---------- 3. Store it in localStorage ---------- */
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(orderObj));
    console.info('[Fritzy Prefill] Cart filled:', orderObj);
  } catch (e) {
    console.error('[Fritzy Prefill] Could not write to localStorage:', e);
  }

  /* ---------- 4. (Optional) clean the URL ---------- */
  params.delete('prefill');
  const clean = location.pathname + (params.toString() ? '?' + params : '');
  history.replaceState({}, '', clean);
})();
