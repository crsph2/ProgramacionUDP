(function () {
  'use strict';

  /* =========================================================
     1. ESTADO POR DEFECTO
     ========================================================= */
  var KEY = 'ficha-programacion-udp-v2';
  var OLD_KEY = 'ficha-programacion-udp-v1';

  var DEFAULT_STATE = {
    role: 'estudiante',
    meta: { fichaNum: '01', unidad: 'Unidad 1 · Fundamentos de programación' },
    docente: {
      ra1: 'Identificar los conceptos básicos de la programación: algoritmo, variable, tipo de dato y estructura de control.',
      ra2: 'Diseñar algoritmos simples en pseudocódigo para resolver problemas cotidianos.',
      ra3: 'Implementar programas básicos en Python aplicando buenas prácticas de legibilidad.',
      c1: 'Algoritmos y pseudocódigo',
      c2: 'Variables, tipos de datos y operadores',
      c3: 'Estructuras de control: condicionales y ciclos'
    },
    estudiante: { nombre: '', seccion: '', fecha: '', puntaje: '' },
    prep: [
      { t: 'Leí la ficha completa', v: false },
      { t: 'Tengo el entorno de programación instalado', v: false },
      { t: 'Revisé el material de la unidad', v: false },
      { t: 'Anoté mis dudas para el docente', v: false }
    ],
    preguntas: [
      { tipo: 'texto', tag: 'P1 · Concepto', pts: '', pregunta: '¿Qué es un algoritmo y para qué sirve?', respuesta: '' },
      { tipo: 'salida', tag: 'P2 · ¿Qué imprime?', pts: '',
        codigo: 'x = 3\nfor i in range(2):\n    x = x + i\nprint(x)', salida: '' },
      { tipo: 'bug', tag: 'P3 · Encuentra el bug', pts: '',
        codigo: 'notas = [5.0, 6.0, 7.0]\npromedio = sum(notas) / 2\nprint(promedio)', linea: '', correccion: '' },
      { tipo: 'texto', tag: 'P4 · Explícalo a un amigo', pts: '', pregunta: '¿En qué se diferencia una variable de una constante?', respuesta: '' }
    ],
    actividades: [
      { nivel: 'NIVEL 1 · Calentamiento', min: '', modo: 'Individual',
        enunciado: 'Escribe en pseudocódigo los pasos para calcular el promedio de tres notas.', trabajo: '', ok: false },
      { nivel: 'NIVEL 2 · Desafío', min: '', modo: 'En parejas',
        enunciado: 'Problema que combina dos o más contenidos.', trabajo: '', ok: false },
      { nivel: 'NIVEL 3 · Modo experto', min: '', modo: 'Bonus opcional',
        enunciado: 'Reto abierto: crear, optimizar o extender.', trabajo: '', ok: false }
    ],
    aprendizaje: {
      hoy: '', dudas: '', energia: -1,
      opts: [
        { t: 'Lo domino, podría explicarlo' }, { t: 'Voy bien' },
        { t: 'Necesito practicar más' }, { t: 'Necesito ayuda' }
      ]
    }
  };

  /* =========================================================
     2. ESTADO (carga, guardado, rutas)
     ========================================================= */
  function isObj(v) { return v !== null && typeof v === 'object'; }
  function clone(v) { return isObj(v) ? JSON.parse(JSON.stringify(v)) : v; }

  /* Mezcla por posición en arreglos: así un cambio en los valores por
     defecto no queda tapado por datos guardados antiguos. */
  function merge(base, over) {
    if (over === undefined || over === null) { return clone(base); }
    if (Array.isArray(base)) {
      if (!Array.isArray(over)) { return clone(base); }
      return base.map(function (b, i) { return merge(b, over[i]); });
    }
    if (isObj(base)) {
      if (!isObj(over)) { return clone(base); }
      var out = {};
      for (var k in base) { out[k] = merge(base[k], over[k]); }
      return out;
    }
    return (typeof over === typeof base) ? over : base;
  }

  function readJSON(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }

  var state = (function () {
    var saved = readJSON(KEY);
    if (!saved) { /* migrar lo básico de la versión anterior */
      var old = readJSON(OLD_KEY);
      if (old) { saved = { role: old.role, meta: old.meta, docente: old.docente, estudiante: old.estudiante }; }
    }
    return merge(DEFAULT_STATE, saved || {});
  })();

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      var d = new Date();
      document.getElementById('saved').textContent = '✓ Guardado ' +
        ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    } catch (e) {
      document.getElementById('saved').textContent = '⚠ No se pudo guardar en este navegador';
    }
  }

  function getPath(o, path) {
    return path.split('.').reduce(function (a, k) { return (a === null || a === undefined) ? undefined : a[k]; }, o);
  }
  function setPath(o, path, v) {
    var ks = path.split('.'), last = ks.pop(), t = o;
    for (var i = 0; i < ks.length; i++) { t = t[ks[i]]; }
    if (t) { t[last] = v; }
  }

  /* =========================================================
     3. HELPERS DOM
     ========================================================= */
  function el(tag, cls, attrs) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    for (var k in (attrs || {})) { n.setAttribute(k, attrs[k]); }
    return n;
  }
  function ed(tag, key, owner, ph, cls, multiline) {
    var n = el(tag, 'editable' + (cls ? ' ' + cls : ''),
      { 'data-key': key, 'data-owner': owner, 'data-placeholder': ph });
    if (multiline) { n.setAttribute('data-multiline', '1'); }
    n.textContent = getPath(state, key) || '';
    return n;
  }
  function field(tag, cls, key, ph, extra) {
    var n = el(tag, cls, { 'data-key': key, 'data-owner': 'estudiante' });
    if (ph) { n.setAttribute('placeholder', ph); }
    for (var k in (extra || {})) { n.setAttribute(k, extra[k]); }
    n.value = getPath(state, key) || '';
    return n;
  }
  function txt(tag, cls, text) { var n = el(tag, cls); n.textContent = text; return n; }
  function bars(on) {
    var b = el('span', 'bars', { 'aria-hidden': 'true' });
    for (var i = 0; i < 4 && b.children.length < (on === 'lv' ? 3 : 4); i++) { b.appendChild(el('i', i < on ? 'on' : '')); }
    return b;
  }
  function barsN(total, on) {
    var b = el('span', 'bars', { 'aria-hidden': 'true' });
    for (var i = 0; i < total; i++) { b.appendChild(el('i', i < on ? 'on' : '')); }
    return b;
  }

  /* Bloque de código con numeración de líneas */
  function codeBlock(key) {
    var w = el('div', 'code');
    var g = el('span', 'ln', { 'aria-hidden': 'true' });
    var c = ed('div', key, 'docente', '# Pega aquí el código', 'code-text', true);
    w.appendChild(g); w.appendChild(c);
    return w;
  }
  function updateGutters() {
    var all = document.querySelectorAll('.code');
    Array.prototype.forEach.call(all, function (w) {
      var n = (w.querySelector('.code-text').textContent || '').split('\n').length, s = [];
      for (var i = 1; i <= n; i++) { s.push(i); }
      w.querySelector('.ln').textContent = s.join('\n');
    });
  }
  function autosize(ta) {
    if (!ta.classList.contains('ruled')) { return; }
    ta.style.height = 'auto';
    ta.style.height = Math.max(ta.scrollHeight, 84) + 'px';
  }

  /* =========================================================
     4. RENDER
     ========================================================= */
  function renderStatic() {
    var nodes = document.querySelectorAll('[data-key]:not(.q *):not(.act *)');
    Array.prototype.forEach.call(nodes, function (n) {
      if (n.closest('#preguntas, #actividades, #aprendizaje')) { return; }
      var v = getPath(state, n.dataset.key); v = (v === undefined || v === null) ? '' : String(v);
      if (n.tagName === 'INPUT') { n.value = v; } else { n.textContent = v; }
    });
  }

  function renderPrep() {
    var c = document.getElementById('prep'); c.innerHTML = '';
    c.appendChild(txt('b', null, 'Antes de partir:'));
    state.prep.forEach(function (o, j) {
      var l = el('label', 'chk');
      var i = el('input', null, { type: 'checkbox', 'data-chk': 'prep.' + j + '.v' });
      i.checked = !!o.v;
      l.appendChild(i);
      l.appendChild(ed('span', 'prep.' + j + '.t', 'docente', 'Ítem'));
      c.appendChild(l);
    });
  }

  function buildQuestion(q, i) {
    var p = 'preguntas.' + i + '.';
    var art = el('article', 'q');
    var head = el('div', 'q-head', { role: 'button', tabindex: '0', 'aria-expanded': 'true' });
    head.appendChild(ed('span', p + 'tag', 'docente', 'Etiqueta', 'q-tag'));
    var pts = el('span', 'pts');
    pts.appendChild(ed('span', p + 'pts', 'docente', '___'));
    pts.appendChild(document.createTextNode(' pts'));
    pts.appendChild(txt('span', 'chev', '▾'));
    head.appendChild(pts);

    var body = el('div', 'q-body');
    if (q.tipo === 'texto') {
      body.appendChild(ed('div', p + 'pregunta', 'docente', 'Escribe aquí la pregunta', 'prompt', true));
      body.appendChild(field('textarea', 'ruled', p + 'respuesta', 'Escribe aquí tu respuesta…', { rows: '3', 'aria-label': 'Respuesta' }));
    } else if (q.tipo === 'salida') {
      body.appendChild(codeBlock(p + 'codigo'));
      var r = el('label', 'inline'); r.appendChild(txt('span', null, '>>> Salida:'));
      r.appendChild(field('input', 'line', p + 'salida', '', { type: 'text' }));
      body.appendChild(r);
    } else {
      body.appendChild(codeBlock(p + 'codigo'));
      var r2 = el('div', 'inline');
      r2.appendChild(txt('span', null, 'Línea'));
      r2.appendChild(field('input', 'line short', p + 'linea', '', { type: 'text', 'aria-label': 'Número de línea' }));
      r2.appendChild(txt('span', null, '· Corrección:'));
      r2.appendChild(field('input', 'line', p + 'correccion', '', { type: 'text', 'aria-label': 'Corrección' }));
      body.appendChild(r2);
    }
    art.appendChild(head); art.appendChild(body);
    return art;
  }

  function buildActivity(a, i) {
    var p = 'actividades.' + i + '.';
    var art = el('article', 'act lv' + (i + 1) + (a.ok ? ' done' : ''));
    var head = el('div', 'act-head');
    head.appendChild(ed('span', p + 'nivel', 'docente', 'Nivel'));
    head.appendChild(barsN(3, i + 1));
    var body = el('div', 'act-body');
    var meta = el('div', 'act-meta');
    meta.appendChild(txt('span', null, '◷'));
    meta.appendChild(ed('span', p + 'min', 'docente', '___'));
    meta.appendChild(document.createTextNode(' min ·'));
    meta.appendChild(ed('span', p + 'modo', 'docente', 'Modalidad'));
    body.appendChild(meta);
    body.appendChild(ed('div', p + 'enunciado', 'docente', 'Enunciado de la actividad', 'act-text', true));
    body.appendChild(field('textarea', 'grid', p + 'trabajo', 'Tu código o desarrollo…', { rows: '5', 'aria-label': 'Espacio de trabajo' }));
    var l = el('label', 'chk');
    var c = el('input', null, { type: 'checkbox', 'data-chk': p + 'ok' });
    c.checked = !!a.ok;
    l.appendChild(c); l.appendChild(txt('span', null, 'Completado'));
    body.appendChild(l);
    art.appendChild(head); art.appendChild(body);
    return art;
  }

  function renderPreguntas() {
    var c = document.getElementById('preguntas'); c.innerHTML = '';
    state.preguntas.forEach(function (q, i) { c.appendChild(buildQuestion(q, i)); });
    var t = c.querySelectorAll('textarea'); Array.prototype.forEach.call(t, autosize);
  }
  function renderActividades() {
    var c = document.getElementById('actividades'); c.innerHTML = '';
    state.actividades.forEach(function (a, i) { c.appendChild(buildActivity(a, i)); });
  }
  function renderAprendizaje() {
    var c = document.getElementById('aprendizaje'); c.innerHTML = '';
    var left = el('div', 'learn-l');
    [['hoy', 'Hoy aprendí que…'], ['dudas', 'Todavía tengo dudas sobre…']].forEach(function (f) {
      var d = el('div');
      d.appendChild(txt('label', null, f[1]));
      d.lastChild.setAttribute('for', 'f_' + f[0]);
      var ta = field('textarea', 'ruled', 'aprendizaje.' + f[0], '', { rows: '3', id: 'f_' + f[0] });
      d.appendChild(ta); left.appendChild(d);
    });
    var box = el('div', 'energy', { role: 'radiogroup', 'aria-label': 'Mi nivel de energía en este tema' });
    box.appendChild(txt('h3', null, 'Mi nivel de energía en este tema:'));
    state.aprendizaje.opts.forEach(function (o, j) {
      var l = el('label', 'eopt');
      var r = el('input', null, { type: 'radio', name: 'energia', 'data-radio': 'aprendizaje.energia', 'data-val': String(j) });
      r.checked = (state.aprendizaje.energia === j);
      l.appendChild(r);
      l.appendChild(barsN(4, 4 - j));
      l.appendChild(ed('span', 'aprendizaje.opts.' + j + '.t', 'docente', 'Opción'));
      box.appendChild(l);
    });
    c.appendChild(left); c.appendChild(box);
    var t = c.querySelectorAll('textarea'); Array.prototype.forEach.call(t, autosize);
  }

  /* =========================================================
     5. VISTAS Y PROGRESO
     ========================================================= */
  function applyRole() {
    var role = (state.role === 'docente') ? 'docente' : 'estudiante';
    document.body.dataset.role = role;

    Array.prototype.forEach.call(document.querySelectorAll('[data-owner]'), function (n) {
      var can = (n.dataset.owner === role);
      if (n.tagName === 'TEXTAREA' || n.tagName === 'INPUT') { n.readOnly = !can; }
      else { n.setAttribute('contenteditable', can ? 'true' : 'false'); }
    });
    Array.prototype.forEach.call(document.querySelectorAll('input[type=checkbox],input[type=radio]'), function (i) {
      i.disabled = (role !== 'estudiante');
    });
    Array.prototype.forEach.call(document.querySelectorAll('.role-btn'), function (b) {
      var on = (b.dataset.role === role);
      b.classList.toggle('active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    document.getElementById('hint').textContent = (role === 'docente')
      ? 'Vista docente · Los campos con fondo rosado son editables: N° de ficha, unidad, RA, contenidos, preguntas, código, puntajes y actividades. Los cambios se ven de inmediato en la vista del estudiante.'
      : 'Vista estudiante · Completa tu nombre, sección y fecha, responde cada pregunta y marca las actividades que termines. Tu avance se guarda solo en este navegador.';
    Array.prototype.forEach.call(document.querySelectorAll('textarea'), autosize);
    updateGutters();
    progress();
  }

  function progress() {
    var s = state, q = s.preguntas, done = 0;
    var items = [
      q[0].respuesta, q[1].salida, (q[2].linea && q[2].correccion), q[3].respuesta,
      s.actividades[0].ok, s.actividades[1].ok, s.actividades[2].ok,
      s.aprendizaje.hoy, s.aprendizaje.dudas, s.aprendizaje.energia >= 0
    ];
    items.forEach(function (v) { if (v && String(v).trim() !== '') { done++; } });
    var pct = Math.round(done / items.length * 100);
    document.getElementById('barFill').style.width = pct + '%';
    document.querySelector('.bar').setAttribute('aria-valuenow', String(pct));
    document.getElementById('progTxt').textContent = done + ' / ' + items.length + ' completado';
  }

  /* =========================================================
     6. INTERACCIÓN
     ========================================================= */
  function toggleQ(q) {
    var closed = q.classList.toggle('closed');
    q.querySelector('.q-head').setAttribute('aria-expanded', closed ? 'false' : 'true');
  }
  document.addEventListener('click', function (e) {
    var h = e.target.closest('.q-head');
    if (!h || e.target.closest('[contenteditable="true"]')) { return; }
    toggleQ(h.closest('.q'));
  });
  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if ((e.key === 'Enter' || e.key === ' ') && t.classList && t.classList.contains('q-head')) {
      e.preventDefault(); toggleQ(t.closest('.q')); return;
    }
    if (e.key === 'Enter' && t.isContentEditable) {
      e.preventDefault();
      if (t.dataset.multiline) { document.execCommand('insertText', false, '\n'); } else { t.blur(); }
    }
  });

  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!t.dataset || !t.dataset.key) { return; }
    if (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT') { setPath(state, t.dataset.key, t.value); autosize(t); }
    else if (t.isContentEditable) { setPath(state, t.dataset.key, t.textContent); }
    else { return; }
    if (t.dataset.multiline) { updateGutters(); }
    save(); progress();
  });

  document.addEventListener('paste', function (e) {
    if (!e.target.isContentEditable) { return; }
    e.preventDefault();
    var tx = (e.clipboardData || window.clipboardData).getData('text/plain');
    if (!e.target.dataset.multiline) { tx = tx.replace(/\s*\n\s*/g, ' '); }
    document.execCommand('insertText', false, tx);
  });

  document.addEventListener('change', function (e) {
    var i = e.target;
    if (!i.matches) { return; }
    if (i.matches('input[data-chk]')) {
      setPath(state, i.dataset.chk, i.checked);
      var card = i.closest('.act'); if (card) { card.classList.toggle('done', i.checked); }
    } else if (i.matches('input[data-radio]')) {
      setPath(state, i.dataset.radio, Number(i.dataset.val));
    } else { return; }
    save(); progress();
  });

  Array.prototype.forEach.call(document.querySelectorAll('.role-btn'), function (b) {
    b.addEventListener('click', function () { state.role = b.dataset.role; save(); applyRole(); });
  });
  document.getElementById('printBtn').addEventListener('click', function () { window.print(); });
  document.getElementById('resetBtn').addEventListener('click', function () {
    if (window.confirm('¿Restablecer la ficha a su estado original?\n\nSe borrarán las ediciones y las respuestas guardadas en este navegador.')) {
      try { localStorage.removeItem(KEY); } catch (e) {}
      window.location.reload();
    }
  });

  /* =========================================================
     7. INICIO
     ========================================================= */
  renderStatic();
  renderPrep();
  renderPreguntas();
  renderActividades();
  renderAprendizaje();
  applyRole();
})();
