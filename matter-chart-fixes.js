(function () {
  if (window.__matterChartFixesLoaded) return;
  window.__matterChartFixesLoaded = true;

  const injectPageStyle = () => {
    if (document.getElementById('matter-chart-fixes-style')) return;
    const st = document.createElement('style');
    st.id = 'matter-chart-fixes-style';
    st.textContent = `
      .contenedor-grafico,
      .contenedor-grafico-alto {
        display: block;
        margin-bottom: 20px;
      }
    `;
    (document.head || document.documentElement).appendChild(st);
  };

  const applyChartFixes = (chart, px) => {
    if (chart.shadowRoot && !chart.dataset.heightApplied) {
      const style = document.createElement('style');
      style.textContent = `
        .contenedor {
          height: auto !important;
          min-height: 0 !important;
        }
        .canvas-container {
          height: ${px}px !important;
          min-height: ${px}px !important;
          position: relative !important;
          padding: 0px !important;
        }
        canvas {
          max-height: 100% !important;
        }
      `;
      chart.shadowRoot.appendChild(style);
      chart.dataset.heightApplied = '1';
    }

    const inst = chart.chart;
    const resp = chart._response;
    if (inst && inst.data && resp && resp[resp.namedataset || 'data'] && !chart.dataset.colorsApplied) {
      const fontFamily = '"Source Sans 3", "Source Sans Pro", Arial, Helvetica, sans-serif';
      const srcDatasets = resp[resp.namedataset || 'data'].datasets || [];
      if (inst.options) {
        inst.options.font = Object.assign({}, inst.options.font, { family: fontFamily });
        if (inst.options.plugins) {
          inst.options.plugins.colors = { enabled: false, forceOverride: false };
          if (inst.options.plugins.legend && inst.options.plugins.legend.labels) {
            inst.options.plugins.legend.labels.font = Object.assign(
              {},
              inst.options.plugins.legend.labels.font,
              { family: fontFamily }
            );
          }
          if (inst.options.plugins.tooltip) {
            inst.options.plugins.tooltip.titleFont = Object.assign(
              {},
              inst.options.plugins.tooltip.titleFont,
              { family: fontFamily }
            );
            inst.options.plugins.tooltip.bodyFont = Object.assign(
              {},
              inst.options.plugins.tooltip.bodyFont,
              { family: fontFamily }
            );
          }
        }
        if (inst.options.scales) {
          Object.values(inst.options.scales).forEach((scale) => {
            if (scale && scale.ticks) {
              scale.ticks.font = Object.assign({}, scale.ticks.font, { family: fontFamily });
            }
          });
        }
      }
      inst.data.datasets.forEach((ds, i) => {
        const src = srcDatasets[i];
        if (!src) return;
        if (src.backgroundColor) ds.backgroundColor = src.backgroundColor;
        if (src.borderColor) ds.borderColor = src.borderColor;
      });
      inst.update('none');
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => inst.update('none'));
      }
      chart.dataset.colorsApplied = '1';
    }
  };

  const start = () => {
    injectPageStyle();
    const runAll = () => {
      let pending = false;
      document.querySelectorAll('.contenedor-grafico-alto matter-chart').forEach((c) => {
        applyChartFixes(c, 600);
        if (!c.dataset.colorsApplied) pending = true;
      });
      document.querySelectorAll('.contenedor-grafico matter-chart').forEach((c) => {
        applyChartFixes(c, 380);
        if (!c.dataset.colorsApplied) pending = true;
      });
      return pending;
    };

    let tries = 0;
    const timer = setInterval(() => {
      tries += 1;
      const stillPending = runAll();
      if (!stillPending || tries >= 40) {
        clearInterval(timer);
        window.dispatchEvent(new Event('resize'));
      }
    }, 250);
  };

  if (document.readyState === 'complete') {
    start();
  } else {
    window.addEventListener('load', start);
  }
})();
