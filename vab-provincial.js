(function () {
  const scriptEl = document.currentScript;
  const baseUrl = scriptEl && scriptEl.src
    ? scriptEl.src.replace(/[^/]+$/, '')
    : 'https://dbarrionuevom.github.io/jsonexamples/';

  const init = () => {
    const root = document.getElementById('vp-root');
    if (!root || root.dataset.vpInitialized) return;
    root.dataset.vpInitialized = '1';

    root.innerHTML = `
      <h2>VAB digital por provincias</h2>
      <p class="vp-sub">Valor añadido bruto, VAB digital y aportación de cada sección de actividad al VAB digital de cada provincia, con el puesto de cada provincia por sección y en el total. Elige el año y la provincia.</p>
      <div class="vp-ctl">
        <label for="vp-year">Año <select id="vp-year"></select></label>
        <label for="vp-prov">Provincia <select id="vp-prov"></select></label>
        <span class="vp-l" id="vp-rk-l">Puesto según
          <span class="vp-seg" role="group" aria-labelledby="vp-rk-l" id="vp-rk">
            <button type="button" data-v="dig" aria-pressed="true">VAB digital</button>
            <button type="button" data-v="id" aria-pressed="false">Intensidad digital</button>
          </span>
        </span>
        <span class="vp-toast" id="vp-toast" role="status"></span>
        <button type="button" class="vp-btn" id="vp-copy">Copiar tabla para Excel</button>
      </div>
      <div id="vp-body"><p class="vp-sub">Cargando datos…</p></div>
      <p class="vp-note">Elaboración propia de la Agencia Digital de Andalucía a partir de la Contabilidad Provincial Anual del IECA (2023, provisional) y de la intensidad digital por sección de Ivie-Cotec. En todas las secciones, la parte del VAB digital que viene del trabajo (70 %) se reparte entre provincias según la proporción de titulados de cada sección (afiliados por cuenta ajena en los grupos de cotización 1 y 2, IECA-BADEA, consulta 829); el total andaluz de cada sección coincide con Ivie-Cotec. El resultado de Sevilla incluye el efecto de los servicios centrales que se concentran en la provincia (efecto sede). Importes en miles de euros. Es una estimación, no una estadística oficial.</p>
    `;

    fetch(baseUrl + 'vab-provincial-data.json')
      .then((r) => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then((D) => mount(D))
      .catch((err) => {
        const body = document.getElementById('vp-body');
        if (body) body.innerHTML = `<div class="vp-empty"><b>Error al cargar los datos</b><span>${err.message}</span></div>`;
      });
  };

  const mount = (D) => {
    const P = ['Almería','Cádiz','Córdoba','Granada','Huelva','Jaén','Málaga','Sevilla'];
    const YEARS = ['2023','2022','2021','2020','2019'];
    const S = { y: '2023', p: 'all', rk: 'dig' };
    const $ = (id) => document.getElementById(id);

    let NF;
    try {
      NF = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0, useGrouping: 'always' });
      NF.format(1234);
    } catch (e) {
      NF = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });
    }
    const PF = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const eur = (v) => NF.format(Math.round(v));
    const pct = (v) => PF.format(v * 100) + '%';

    $('vp-year').innerHTML = YEARS.map((y) => `<option value="${y}">${y}${D[y] ? '' : ' (sin datos)'}</option>`).join('');
    $('vp-prov').innerHTML = '<option value="all">Todas</option>' + P.map((p, i) => `<option value="${i}">${p}</option>`).join('');

    function ranks(v) {
      const mx = Math.max(...v), mn = Math.min(...v);
      if (mx - mn <= 1e-9 * Math.max(Math.abs(mx), 1e-12)) return v.map(() => null);
      return v.map((x) => 1 + v.filter((y) => y - x > 1e-9 * Math.abs(x || 1)).length);
    }

    function calc(secs) {
      const tv = Array(9).fill(0), td = Array(9).fill(0);
      secs.forEach((s) => {
        for (let k = 0; k < 9; k++) { tv[k] += s.vab[k]; td[k] += s.dig[k]; }
      });
      const rows = secs.map((s) => {
        const id = s.vab.map((v, k) => (v ? s.dig[k] / v : 0));
        return {
          ...s,
          id,
          ap: s.dig.map((d, k) => (td[k] ? d / td[k] : 0)),
          rDig: ranks(s.dig.slice(0, 8)),
          rId: ranks(id.slice(0, 8))
        };
      });
      const tid = tv.map((v, k) => td[k] / v);
      return { rows, tv, td, tid, rDig: ranks(td.slice(0, 8)), rId: ranks(tid.slice(0, 8)) };
    }

    const pk = (r, why) =>
      r == null
        ? `<span class="tie" title="${why}">—</span>`
        : `<span class="pk ${r === 1 ? 'r1' : r === 8 ? 'r8' : ''}">${r}º</span>`;
    const tieDig = 'Sin VAB digital en ninguna provincia';
    const tieId = 'Misma intensidad digital en las 8 provincias';

    function render() {
      document.querySelectorAll('#vp-rk button').forEach((b) =>
        b.setAttribute('aria-pressed', String(b.dataset.v === S.rk))
      );
      const secs = D[S.y], body = $('vp-body');
      $('vp-copy').hidden = !secs;
      if (!secs) {
        body.innerHTML = `<div class="vp-empty"><b>Datos de ${S.y} todavía no disponibles</b><span>El VAB digital provincial de ${S.y} se está calculando con el mismo método. Por ahora solo está publicado 2023.</span></div>`;
        return;
      }
      const C = calc(secs);
      const ks = S.p === 'all' ? [0, 1, 2, 3, 4, 5, 6, 7] : [+S.p];
      const order = [0, 1, 2, 3, 4, 5, 6, 7].sort((a, b) => C.tid[b] - C.tid[a]);
      const tiles =
        order
          .map(
            (k) =>
              `<div class="vp-tile"><div class="p">${P[k]}<b>${C.rId[k]}º</b></div><div class="v">${pct(C.tid[k])}</div><div class="s">${eur(C.td[k] / 1000)} M€ de VAB digital · ${C.rDig[k]}º en volumen</div></div>`
          )
          .join('') +
        `<div class="vp-tile and"><div class="p">Andalucía</div><div class="v">${pct(C.tid[8])}</div><div class="s">${eur(C.td[8] / 1000)} M€ de VAB digital</div></div>`;

      const rkOf = (o, k) => (S.rk === 'dig' ? pk(o.rDig[k], tieDig) : pk(o.rId[k], tieId));
      let h =
        `<table id="vp-tbl"><thead><tr><th class="sec" rowspan="2">Sección</th><th class="id0" rowspan="2">Intensidad digital<br>Andalucía</th>` +
        ks.map((k) => `<th class="prov" colspan="5">${P[k]}</th>`).join('') +
        `<th class="prov" colspan="3">Andalucía</th></tr><tr>` +
        ks.map(() => `<th>VAB</th><th>VAB digital</th><th>Aportación al VAB digital</th><th>Intensidad digital</th><th>Puesto</th>`).join('') +
        `<th>VAB</th><th>VAB digital</th><th>Aportación al VAB digital</th></tr></thead><tbody>`;

      C.rows.forEach((s) => {
        h +=
          `<tr><td class="sec"><b>${s.c}</b> ${s.n}</td><td class="id0">${pct(s.id[8])}</td>` +
          ks
            .map(
              (k) =>
                `<td class="g0">${eur(s.vab[k])}</td><td>${eur(s.dig[k])}</td><td>${pct(s.ap[k])}</td><td>${pct(s.id[k])}</td><td class="rk">${rkOf(s, k)}</td>`
            )
            .join('') +
          `<td class="g0 and">${eur(s.vab[8])}</td><td class="and">${eur(s.dig[8])}</td><td class="and">${pct(s.ap[8])}</td></tr>`;
      });

      h +=
        `<tr class="tot"><td class="sec">TOTAL</td><td>${pct(C.tid[8])}</td>` +
        ks
          .map(
            (k) =>
              `<td class="g0">${eur(C.tv[k])}</td><td>${eur(C.td[k])}</td><td>100,00%</td><td>${pct(C.tid[k])}</td><td class="rk">${rkOf(C, k)}</td>`
          )
          .join('') +
        `<td class="g0">${eur(C.tv[8])}</td><td>${eur(C.td[8])}</td><td>100,00%</td></tr>`;

      h +=
        `<tr class="ids"><td class="sec">Intensidad digital provincial (VAB digital / VAB)</td><td>${pct(C.tid[8])}</td>` +
        ks.map((k) => `<td class="g0" colspan="4">${pct(C.tid[k])}</td><td class="rk">${pk(C.rId[k], tieId)}</td>`).join('') +
        `<td class="g0" colspan="3">${pct(C.tid[8])}</td></tr></tbody></table>`;

      body.innerHTML =
        `<div style="display:grid;gap:16px;min-width:0"><div style="display:grid;gap:8px"><p class="vp-h">Clasificación por intensidad digital provincial, ${S.y}</p><div class="vp-rank">${tiles}</div></div>` +
        `<div class="vp-ttl"><h3>${S.y}</h3><span>VAB y VAB digital en miles de euros. Aportación: peso de la sección en el VAB digital de la provincia. Puesto entre las 8 provincias según ${S.rk === 'dig' ? 'el VAB digital' : 'la intensidad digital'}.</span></div>` +
        `<div class="vp-scroll" id="vp-scroll">${h}</div></div>`;

      const tbl = $('vp-tbl');
      if (tbl) {
        tbl.style.setProperty('display', 'table', 'important');
        tbl.style.setProperty('overflow', 'visible', 'important');
        tbl.style.setProperty('width', 'max-content', 'important');
      }
      const r1 = body.querySelector('thead tr');
      if (r1 && tbl) tbl.style.setProperty('--vp-h1', r1.getBoundingClientRect().height + 'px');
    }

    $('vp-year').addEventListener('change', (e) => { S.y = e.target.value; render(); });
    $('vp-prov').addEventListener('change', (e) => { S.p = e.target.value; render(); });
    $('vp-rk').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      S.rk = b.dataset.v;
      render();
    });
    $('vp-copy').addEventListener('click', () => {
      const t = $('vp-tbl');
      if (!t) return;
      const txt = [...t.rows]
        .map((tr) => [...tr.cells].map((c) => c.textContent.trim() + '\t'.repeat((+c.colSpan || 1) - 1)).join('\t'))
        .join('\n');
      const done = (m) => {
        $('vp-toast').textContent = m;
        setTimeout(() => ($('vp-toast').textContent = ''), 3500);
      };
      const fb = () => {
        const ta = document.createElement('textarea');
        ta.value = txt;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        let ok = false;
        try { ok = document.execCommand('copy'); } catch (e) {}
        ta.remove();
        done(ok ? 'Tabla copiada. Pégala en Excel.' : 'No se pudo copiar en este navegador.');
      };
      try { navigator.clipboard.writeText(txt).then(() => done('Tabla copiada. Pégala en Excel.'), fb); } catch (e) { fb(); }
    });

    render();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
