'use strict';

const ObservationOcean = (() => {
  const hourMs = 3600000;
  const pad = x => String(x).padStart(2, '0');
  const months = ['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];
  const day = d => d.getUTCDate() + ' ' + months[d.getUTCMonth()];

  function attach(map, loadSettings) {
    const get = id => document.getElementById(id);
    const current = get('l-current'), heat = get('l-speed'), button = get('currentToggle');
    const slider = get('modelHour'), play = get('playHours'), notice = get('oceanNotice');
    const markers = get('drifters'), card = get('driftCard'), place = get('placeDrops');
    const root = document.documentElement;
    let field, simulation, flow, speed, settings, pending;
    let enabled = false, placing = false, hour = 0, timer = null, positions = [];
    let requested = false, requestDrop = false;

    function message(text) {
      notice.hidden = !text;
      notice.textContent = text;
    }
    function setPlacing(on) {
      placing = on && simulation.size < settings.limit;
      root.classList.toggle('placing', placing);
      place.setAttribute('aria-pressed', String(placing));
      place.textContent = placing ? 'Bitti' : '+ Bırak';
    }
    function summary(error) {
      card.hidden = !enabled || (!placing && !simulation.size);
      get('dropCount').textContent = simulation.size + ' / ' + settings.limit;
      get('clearDrops').disabled = !simulation.size;
      place.disabled = simulation.size >= settings.limit;
      const count = state => positions.filter(p => p.state === state).length;
      const parts = [];
      if (error) parts.push(error);
      else if (placing) parts.push('Denize dokunarak D-90 bırakın.');
      if (place.disabled) parts.push('Bırakma sınırına ulaşıldı.');
      if (count('drifting')) parts.push(count('drifting') + ' sürükleniyor');
      if (count('beached')) parts.push(count('beached') + ' karaya çıktı');
      if (count('outside')) parts.push(count('outside') + ' alan dışında');
      if (count('missing')) parts.push(count('missing') + ' veri yok');
      if (simulation.size > positions.length) parts.push((simulation.size - positions.length) + ' henüz bırakılmadı');
      get('dropState').textContent = parts.join(' · ');
    }
    function project() {
      if (!enabled) return;
      positions.forEach(({lon, lat}, i) => {
        const p = map.project([lon, lat]), marker = markers.children[i];
        const back = map.getZoom() < 6 && map.unproject(p);
        marker.hidden = !Number.isFinite(p.x + p.y) ||
          (!!back && (Math.abs(back.lng - lon) > 0.03 || Math.abs(back.lat - lat) > 0.03));
        marker.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)';
      });
    }
    function display(error) {
      positions = simulation.at(hour);
      while (markers.childElementCount > positions.length) markers.lastElementChild.remove();
      positions.forEach((p, i) => {
        const marker = markers.children[i] || markers.appendChild(document.createElement('i'));
        marker.dataset.id = p.id;
        marker.dataset.state = p.state;
        marker.dataset.lon = p.lon;
        marker.dataset.lat = p.lat;
      });
      project();
      summary(error);
    }
    function pause() {
      clearInterval(timer);
      timer = null;
      play.setAttribute('aria-pressed', 'false');
      play.setAttribute('aria-label', 'Oynat');
      play.title = 'Oynat';
    }
    function setHour(t) {
      hour = Math.max(0, Math.min(field.nt - 1, Math.round(t)));
      slider.value = hour;
      const local = new Date(field.t0 + (hour + settings.utcOffset) * hourMs);
      const stamp = day(local) + ' ' + pad(local.getUTCHours()) + ':' +
        pad(local.getUTCMinutes()) + ' · Umman UTC+' + settings.utcOffset;
      get('omanTime').textContent = stamp;
      slider.setAttribute('aria-valuetext', stamp);
      get('prevHour').disabled = hour === 0;
      get('nextHour').disabled = hour === field.nt - 1;
      if (hour === field.nt - 1) pause();
      flow.setHour(hour);
      speed(heat.checked, hour);
      display();
    }
    function seek(value) {
      pause();
      setHour(value);
    }
    slider.oninput = () => seek(Number(slider.value));
    get('prevHour').onclick = () => seek(hour - 1);
    get('nextHour').onclick = () => seek(hour + 1);
    play.onclick = () => {
      if (timer !== null) return pause();
      if (hour === field.nt - 1) setHour(0);
      play.setAttribute('aria-pressed', 'true');
      play.setAttribute('aria-label', 'Duraklat');
      play.title = 'Duraklat';
      timer = setInterval(() => setHour(hour + 1), 1000 / settings.hoursPerSecond);
    };
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
    map.on('move', project);
    map.on('resize', project);
    map.on('click', e => {
      if (!enabled || !placing) return;
      const {lng, lat} = e.lngLat;
      const result = simulation.add(hour, lng, lat);
      if (simulation.size >= settings.limit) setPlacing(false);
      display({land: 'Kara seçildi. Denize dokunun.', outside: 'Model alanının dışında.',
        missing: 'Bu noktada akıntı verisi yok.'}[result]);
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && placing) { setPlacing(false); summary(); }
    });
    get('clearDrops').onclick = () => {
      simulation.clear();
      setPlacing(false);
      display();
    };
    place.onclick = () => {
      if (!placing) pause();
      setPlacing(!placing);
      summary();
    };

    async function load() {
      const [ocean, record] = await Promise.all([
        OceanField.load('../map/data/'),
        loadSettings().then(r => r.ok ? r.json() : null)
      ]);
      if (record?.schema !== 'rasat.marine.drift/1' || record.status !== 'SİMÜLASYON' ||
          !record.source || !record.assumptions?.length || !(record.data.hoursPerSecond > 0) ||
          !Number.isInteger(record.data.utcOffset) || record.data.speedBreaks.length !== 6) {
        throw new Error('Invalid drift metadata');
      }
      settings = record.data;
      simulation = DrifterSimulation.create(ocean, settings);
      field = ocean;
      const start = new Date(field.t0), last = new Date(field.t0 + (field.nt - 1) * hourMs);
      get('period').textContent = 'Model analizi · ' + day(start) + ' – ' + day(last) + ' ' + last.getUTCFullYear();
      get('period').title = field.source + ' · ' + start.toISOString() + ' – ' + last.toISOString();
      slider.max = field.nt - 1;
      get('simBadge').textContent = record.status;
      get('simBadge').title = record.assumptions.join(' ');
      get('leeway').textContent = 'VARSAYIM · Rüzgâr payı α = ' + settings.alpha;
      get('leeway').title = record.assumptions[0];
      speed = OceanFlow.heatmap(map, field, settings.speedBreaks);
      flow = OceanFlow.particles(map, field, get('flow'));
    }

    function show(on) {
      enabled = on;
      pause();
      button.setAttribute('aria-pressed', String(on));
      get('oceanTime').hidden = !on;
      slider.disabled = heat.disabled = !on;
      markers.hidden = !on;
      root.classList.toggle('with-ocean', on);
      get('fleet').toggleAttribute('data-current', on);
      if (!on) {
        card.hidden = true;
        heat.checked = false;
        speed?.(false, hour);
        flow?.show(false);
        if (simulation) setPlacing(false);
      }
      map.resize();
      if (on) {
        setPlacing(requestDrop);
        setHour(hour);
        flow.show(true);
      }
    }

    async function toggle(on, drop = false) {
      requested = current.checked = on;
      requestDrop = drop;
      message('');
      if (!on) return show(false);
      if (enabled) {
        if (drop) { pause(); setPlacing(true); summary(); }
        return;
      }
      message('Akıntı yükleniyor…');
      button.setAttribute('aria-busy', 'true');
      if (pending) return;
      try {
        if (!field) {
          pending = load();
          await pending;
        }
        message('');
        if (requested) show(true);
      } catch (error) {
        console.warn('Akıntı katmanı yüklenemedi', error);
        if (requested) message('Akıntı yüklenemedi. Akıntı düğmesiyle yeniden deneyin.');
        requested = current.checked = false;
        show(false);
      } finally {
        pending = null;
        button.removeAttribute('aria-busy');
      }
    }
    current.disabled = button.disabled = false;
    current.onchange = () => toggle(current.checked);
    button.onclick = () => toggle(!requested);
    heat.onchange = () => speed(heat.checked, hour);
    return {drop: () => toggle(true, true)};
  }
  return {attach};
})();
