// ==UserScript==
// @name         Fritzy – préremplir le panier
// @namespace    https://app.fritzy.be/
// @version      1.0
// @description  Injecte un panier dans le localStorage si l'URL contient ?prefill=<Base64>.
// @author       Vous
// @match        https://app.fritzy.be/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function () {
  /** Clé exacte utilisée par Fritzy pour stocker le panier. */
  const STORAGE_KEY = 'bags';

  /* ---------- 1. Lire ?prefill=<payload> dans l'URL ---------- */
  const params = new URLSearchParams(location.search);
  const raw    = params.get('prefill');
  if (!raw) return;                       // Pas de payload → on sort

  /* ---------- 2. Décoder Base64 → objet JS ---------- */
  let orderObj;
  try {
    orderObj = JSON.parse(atob(raw));
  } catch (e) {
    console.error('[Fritzy Prefill] Payload invalide :', e);
    return;
  }

  /* ---------- 3. Stocker dans localStorage ---------- */
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(orderObj));
    console.info('[Fritzy Prefill] Panier injecté →', orderObj);
  } catch (e) {
    console.error('[Fritzy Prefill] Impossible d\'écrire dans localStorage :', e);
  }

  /* ---------- 4. (Optionnel) nettoyer l'URL ---------- */
  params.delete('prefill');
  const clean = location.pathname + (params.toString() ? '?' + params : '');
  history.replaceState({}, '', clean);
})();
