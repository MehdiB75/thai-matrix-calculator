// ---------- Textes (4 langues) ----------
const T = {
  fr: { titre: "Ma calculatrice Matrix Thaï", ecran: "Résultat du calcul",
        effacer: "Effacer (C)", diviser: "Diviser", multiplier: "Multiplier", moins: "Moins", plus: "Plus",
        egal: "Égal à", point: "Point décimal", erreur: "Erreur",
        pause: "Pause", pauseAria: "Mettre l’animation en pause" },
  en: { titre: "My Thai Matrix calculator", ecran: "Calculation result",
        effacer: "Clear (C)", diviser: "Divide", multiplier: "Multiply", moins: "Minus", plus: "Plus",
        egal: "Equals", point: "Decimal point", erreur: "Error",
        pause: "Pause", pauseAria: "Pause the animation" },
  es: { titre: "Mi calculadora Matrix tailandesa", ecran: "Resultado del cálculo",
        effacer: "Borrar (C)", diviser: "Dividir", multiplier: "Multiplicar", moins: "Menos", plus: "Más",
        egal: "Igual a", point: "Punto decimal", erreur: "Error",
        pause: "Pausa", pauseAria: "Pausar la animación" },
  ca: { titre: "La meva calculadora Matrix tailandesa", ecran: "Resultat del càlcul",
        effacer: "Esborrar (C)", diviser: "Dividir", multiplier: "Multiplicar", moins: "Menys", plus: "Més",
        egal: "Igual a", point: "Punt decimal", erreur: "Error",
        pause: "Pausa", pauseAria: "Posar l’animació en pausa" }
};

// Dernier choix du visiteur, sinon langue du navigateur, sinon anglais
let langue = "en";
try {
  const enregistree = localStorage.getItem("langue");
  const navigateur = (navigator.language || "en").slice(0, 2);
  if (T[enregistree]) langue = enregistree;
  else if (T[navigateur]) langue = navigateur;
} catch (e) { /* on garde l'anglais */ }

document.documentElement.lang = langue;
document.title = T[langue].titre;
document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = T[langue][el.dataset.i18n]; });
document.querySelectorAll("[data-i18n-aria]").forEach((el) => { el.setAttribute("aria-label", T[langue][el.dataset.i18nAria]); });

// ---------- Calculatrice ----------
const ecran = document.getElementById("screen");
const OPERATEURS = "+-*/";
let apresResultat = false;
let enErreur = false;

function afficher(texte) {
  ecran.value = texte;
  ecran.scrollLeft = ecran.scrollWidth;   // garde la fin du calcul visible
}

function afficherErreur() {
  enErreur = true;
  apresResultat = false;
  afficher(T[langue].erreur);
}

function clearScreen() {
  enErreur = false;
  apresResultat = false;
  afficher("");
}

function effacerDernier() {
  if (enErreur || apresResultat) { clearScreen(); return; }
  afficher(ecran.value.slice(0, -1));
}

function appendValue(val) {
  if (enErreur) clearScreen();
  if (apresResultat) {
    // Après un résultat : un chiffre commence un nouveau calcul, un opérateur continue avec le résultat
    if (!OPERATEURS.includes(val)) afficher("");
    apresResultat = false;
  }

  const expr = ecran.value;
  const dernier = expr.slice(-1);

  if (OPERATEURS.includes(val)) {
    if (expr === "") { if (val === "-") afficher("-"); return; }   // seul "-" est permis au début
    if (expr === "-") return;
    if (OPERATEURS.includes(dernier)) { afficher(expr.slice(0, -1) + val); return; }   // remplace l'opérateur
    afficher(expr + val);
    return;
  }

  const nombre = expr.split(/[+\-*/]/).pop();   // nombre en cours de saisie
  if (val === ".") {
    if (nombre.includes(".")) return;           // un seul point par nombre
    afficher(expr + (nombre === "" ? "0." : "."));
    return;
  }
  if (nombre === "0") { afficher(expr.slice(0, -1) + val); return; }   // évite "007"
  afficher(expr + val);
}

// Nombre → texte sans notation scientifique (qui casserait la suite du calcul)
function formater(n) {
  const arrondi = parseFloat(n.toPrecision(12));   // 0.1 + 0.2 donne 0.3
  let texte = String(arrondi);
  if (/e/i.test(texte)) {
    if (Math.abs(arrondi) >= 1) return null;       // trop grand pour l'écran
    texte = arrondi.toFixed(12).replace(/\.?0+$/, "");
  }
  return texte === "" || texte === "-0" ? "0" : texte;
}

function calculate() {
  if (enErreur || !ecran.value) return;

  const expr = ecran.value.replace(/[+\-*/.]+$/, "");   // "5+" devient "5"
  if (expr === "") return;                              // rien à calculer (ex. "-" seul)
  // Sécurité : on n'évalue que des nombres et des opérateurs
  if (!/^-?[0-9.]+([+\-*/][0-9.]+)*$/.test(expr)) { afficherErreur(); return; }

  try {
    const resultat = Function(`'use strict'; return (${expr})`)();
    const texte = Number.isFinite(resultat) ? formater(resultat) : null;   // null : division par zéro, nombre trop grand
    if (texte === null) { afficherErreur(); return; }
    afficher(texte);
    apresResultat = true;
  } catch (erreur) {
    afficherErreur();
  }
}

// Clavier : chiffres, opérateurs, Entrée, Retour arrière, Échap
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const touche = e.key;
  // Entrée doit rester utilisable sur un bouton ou un lien (ex. « Pause »)
  const surControle = e.target.closest && e.target.closest("button, a");

  if (/^[0-9]$/.test(touche) || OPERATEURS.includes(touche) || touche === ".") { e.preventDefault(); appendValue(touche); }
  else if (touche === ",") { e.preventDefault(); appendValue("."); }
  else if (touche === "=" || (touche === "Enter" && !surControle)) { e.preventDefault(); calculate(); }
  else if (touche === "Backspace") { e.preventDefault(); effacerDernier(); }
  else if (touche === "Escape" || touche === "Delete") clearScreen();
});

// ---------- Animation Matrix (alphabet thaï) ----------
const canvas = document.getElementById("matrix");
const ctx = canvas.getContext("2d");
const fontSize = 18;
let columns = 0;
let drops = [];

function initDrops() {
  drops = [];
  for (let i = 0; i < columns; i++) drops[i] = Math.floor(Math.random() * -100);
}

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  columns = Math.floor(canvas.width / fontSize);
  initDrops();
}

// Consonnes ก-ฮ + chiffres ๐-๙
const thaiChars = "กขฃคฅฆงจฉชซฌญฎฏฐฑฒณดตถทธนบปผฝพฟภมยรฤลฦวศษสหฬอฮ๐๑๒๓๔๕๖๗๘๙";

function drawMatrix() {
  ctx.fillStyle = "rgba(0, 0, 0, 0.05)";   // effet de fondu noir
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#00FF41";
  ctx.font = `${fontSize}px "Courier New", monospace`;

  for (let i = 0; i < drops.length; i++) {
    const char = thaiChars[Math.floor(Math.random() * thaiChars.length)];
    const y = drops[i] * fontSize;
    ctx.fillText(char, i * fontSize, y);
    if (y > canvas.height && Math.random() > 0.975) drops[i] = 0;
    drops[i]++;
  }
}

// Animation arrêtée si le visiteur a demandé moins de mouvement, ou via le bouton Pause (WCAG 2.2.2)
const mouvementReduit = window.matchMedia("(prefers-reduced-motion: reduce)");
const boutonPause = document.getElementById("pause");
let enPause = false;
let dernierDessin = 0;

function majBoutonPause() { boutonPause.hidden = mouvementReduit.matches; }   // inutile si le mouvement est déjà coupé

function boucle(temps) {
  if (mouvementReduit.matches) { ctx.clearRect(0, 0, canvas.width, canvas.height); return; }
  if (enPause) return;
  if (temps - dernierDessin >= 33) { drawMatrix(); dernierDessin = temps; }
  requestAnimationFrame(boucle);
}

boutonPause.addEventListener("click", () => {
  enPause = !enPause;
  boutonPause.setAttribute("aria-pressed", String(enPause));
  if (!enPause) requestAnimationFrame(boucle);
});

resizeCanvas();
window.addEventListener("resize", resizeCanvas);
mouvementReduit.addEventListener("change", () => { majBoutonPause(); requestAnimationFrame(boucle); });
majBoutonPause();
requestAnimationFrame(boucle);
