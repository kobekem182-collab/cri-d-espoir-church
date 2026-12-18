function studioNode(parent, tag, text) {
  const n = document.createElement(tag);
  n.textContent = text;
  parent.append(n);
  return n;
}
function command(parent, title, fn) {
  const b = studioNode(parent, "button", title);
  b.type = "button";
  b.onclick = async () => {
    b.disabled = true;
    try {
      await fn(b);
    } catch (e) {
      alert("Opération interrompue · " + e.message);
    } finally {
      b.disabled = false;
    }
  };
  return b;
}
async function moderationView(root, request, page = 1) {
  const rows = await request("/admin/moderation?page=" + page);
  root.classList.add("desk");
  root.replaceChildren();
  if (!rows.length) studioNode(root, "p", "Aucun commentaire");
  for (const c of rows.slice(0, 25)) {
    const a = studioNode(root, "article", "");
    studioNode(
      a,
      "h3",
      (c.flagged ? "⚑ Signalé · " : "") + c.title + " · " + c.status,
    );
    studioNode(a, "p", c.body);
    const bar = studioNode(a, "div", "");
    for (const [state, title] of Object.entries({
      published: "Approuver",
      hidden: "Masquer",
      reported: "Signaler",
      deleted: "Supprimer",
      disabled: "Fermer les commentaires",
    }))
      command(bar, title, async () => {
        if (["disabled", "deleted"].includes(state) && !confirm(title + " ?"))
          return;
        await request("/admin/moderation/" + c.id, "PATCH", { state });
        await moderationView(root, request, page);
      });
  }
  if (page > 1)
    command(root, "←", () => moderationView(root, request, page - 1));
  if (rows.length > 25)
    command(root, "→", () => moderationView(root, request, page + 1));
}
async function studioView(root, request, upload, me, tv, podcast = false) {
  const path = tv ? "/admin/television" : "/admin/studio";
  root.classList.add("desk");
  root.innerHTML =
    "<h3>CRI D’ESPOIR " +
    (tv ? "TV" : podcast ? "PODCASTS" : "RADIO") +
    ' — STUDIO</h3><small></small><form></form><div></div><output aria-live="polite"></output><section></section>';
  const [info, form, bar, status, list] = Array.from(root.children).slice(1);
  form.onsubmit = (e) => e.preventDefault();
  const fields = {};
  function field(label, type = "text", parent = form) {
    const wrap = studioNode(parent, "label", label);
    const el = studioNode(
      wrap,
      type === "select" ? "select" : type === "textarea" ? "textarea" : "input",
      "",
    );
    if (el.tagName === "INPUT") el.type = type;
    return el;
  }
  for (const [key, title] of Object.entries({
    title: "Titre *",
    theme: "Thème",
    speaker: "Orateur",
    category: "Catégorie",
    description: "Description",
    language: "Langue",
    date: "Date prévue · heure locale",
  })) {
    fields[key] = field(
      title,
      { description: "textarea", language: "select", date: "datetime-local" }[
        key
      ],
    );
  }
  for (const lang of ["fr", "en", "zh", "hi"])
    fields.language.add(new Option(lang.toUpperCase(), lang));
  fields.title.required = true;
  const choices = studioNode(form, "datalist", "");
  choices.id = podcast
    ? "podcast-categories"
    : tv
      ? "tv-categories"
      : "audio-categories";
  for (const option of [
    "Cultes",
    "Enseignements pastoraux",
    "Prédications",
    "Jeunesse",
    "Émissions spéciales",
    "Événements",
    "Programmes pastoraux",
    "Rediffusions",
  ])
    choices.append(new Option(option, option));
  fields.category.setAttribute("list", choices.id);
  const photo = field("Couverture", "file");
  photo.accept = "image/*";
  if (podcast) {
    root.classList.add("sermon");
    fields.category.value = "Prédications";
    fields.title.placeholder = "Titre de la prédication";
    const more = studioNode(form, "details", "");
    studioNode(more, "summary", "Thème, langue et couverture");
    for (const f of [
      fields.theme,
      fields.category,
      fields.description,
      fields.language,
      fields.date,
      photo,
    ])
      more.append(f.parentElement);
  }
  let page = 1,
    cover = "",
    edit = "",
    stream,
    ctx,
    source,
    work,
    id,
    record,
    busy = false,
    sequence,
    queue,
    pending,
    failed,
    flush,
    started;
  async function metadata() {
    if (!form.reportValidity()) throw Error("Vérifiez le titre");
    if (photo.files.length) {
      cover = await upload(photo.files[0]);
      photo.value = "";
    }
    const m = { cover };
    for (const [k, f] of Object.entries(fields)) m[k] = f.value.trim();
    if (m.date) m.date = new Date(m.date).toISOString();
    return m;
  }
  const save = command(bar, "Enregistrer comme brouillon", async () => {
    const meta = await metadata();
    if (edit) await request("/admin/broadcasts/" + edit, "PATCH", { meta });
    else
      await request(
        path,
        "POST",
        tv ? meta : { mode: "draft", record: false, meta },
      );
    edit = "";
    save.textContent = "Enregistrer comme brouillon";
    status.textContent = "Enregistré";
    if (podcast) save.hidden = true;
    await reload();
  });
  if (podcast) save.hidden = true;
  root.addEventListener("refresh-recordings", () => {
    if (!busy)
      reload().catch(() => (status.textContent = "Actualisation impossible"));
  });
  async function reload() {
    const data = await request(path + "?page=" + page);
    info.textContent =
      (me.display_name || me.name || "") +
      " · " +
      (tv
        ? data.state.handle +
          " · " +
          (data.state.error ||
            data.state.channel?.channel ||
            (data.state.configured ? "À synchroniser" : "Clé API requise"))
        : data.audience +
          " auditeur(s) · " +
          (data.storage.used / 1048576).toFixed(1) +
          " / " +
          data.storage.limit / 1048576 +
          " Mo");
    list.replaceChildren();
    studioNode(
      list,
      "h3",
      podcast
        ? "Prédications et rediffusions"
        : "Historique · " + (tv ? "TV" : "Radio & podcasts"),
    );
    if (page > 1)
      command(list, "←", () => {
        page--;
        return reload();
      });
    if (data.items.length > 20)
      command(list, "→", () => {
        page++;
        return reload();
      });
    for (const row of data.items.slice(0, 20)) {
      const a = studioNode(list, "article", "");
      studioNode(a, "h3", row.meta.title);
      studioNode(
        a,
        "small",
        [
          row.started || row.created,
          ...(podcast
            ? [
                row.phase === "failed"
                  ? "Interrompu"
                  : {
                      draft: "Brouillon",
                      published: "Publié",
                      hidden: "Masqué",
                      archived: "Archivé",
                    }[row.visibility],
              ]
            : [row.phase, row.visibility]),
          row.duration != null ? row.duration + " s" : "",
          row.kind === "radio"
            ? "Pic : " + row.peak
            : row.views != null
              ? row.views + " vues"
              : "",
        ].join(" · "),
      );
      if (row.file) {
        const audio = studioNode(a, "audio", "");
        audio.controls = true;
        audio.preload = "none";
        audio.src = "/api/v1/audio/" + row.id;
      }
      if (row.video_id) {
        const link = studioNode(a, "a", "Voir sur YouTube");
        link.href = "https://www.youtube.com/watch?v=" + row.video_id;
        link.target = "_blank";
      }
      if (row.id === id) continue;
      const actions = studioNode(a, "div", "");
      command(actions, "Modifier", () => {
        edit = row.id;
        save.hidden = false;
        cover = row.meta.cover || "";
        photo.value = "";
        for (const [k, f] of Object.entries(fields))
          f.value = row.meta[k] || "";
        if (row.meta.date) {
          const d = new Date(row.meta.date);
          fields.date.value = new Date(+d - d.getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 16);
        }
        save.textContent = "Valider les modifications";
        form.scrollIntoView();
      });
      for (const [visibility, label] of Object.entries({
        published: "Publier",
        hidden: "Masquer",
        archived: "Archiver",
        deleted: "Supprimer",
      })) {
        if (
          !me.permissions.includes(
            {
              published: "publish",
              hidden: "edit",
              archived: "archive",
              deleted: "delete",
            }[visibility],
          )
        )
          continue;
        if (
          visibility === row.visibility ||
          (visibility === "published" && !row.file && !row.video_id) ||
          (visibility === "deleted" && row.visibility !== "archived")
        )
          continue;
        command(actions, label, async () => {
          if (
            ["archived", "deleted"].includes(visibility) &&
            !confirm(label + " ?")
          )
            return;
          await request(
            "/admin/broadcasts/" + row.id,
            visibility === "deleted" ? "DELETE" : "PATCH",
            { visibility },
          );
          if (podcast)
            status.textContent =
              visibility === "published"
                ? "Rediffusion publiée dans Podcasts."
                : "Modification enregistrée.";
          await reload();
        });
      }
    }
  }
  function release() {
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    ctx?.close();
    ctx = null;
  }
  window.addEventListener("pagehide", release);
  if (tv) {
    const a = studioNode(bar, "a", "YouTube Studio ↗");
    a.href = "https://studio.youtube.com";
    a.target = "_blank";
    studioNode(
      bar,
      "p",
      "Programmation locale uniquement. La diffusion nécessite YouTube Studio et un encodeur.",
    );
    command(bar, "Synchroniser", async () => {
      await request(path + "/sync", "POST", {});
      await reload();
    });
    const video = studioNode(bar, "video", "");
    video.muted = true;
    video.playsInline = true;
    command(bar, "Tester caméra et micro", async () => {
      release();
      stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      video.srcObject = stream;
      await video.play();
    });
    command(bar, "Arrêter le test", release);
    document.addEventListener("section", release, { once: true });
    return reload();
  }
  let gain,
    bass,
    treble,
    wake,
    opening = false;
  const mic = studioNode(bar, "div", "");
  mic.className = "voice-panel";
  mic.innerHTML =
    '<svg aria-hidden="true" viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><rect x="17" y="3" width="14" height="26" rx="7"/><path d="M10 22a14 14 0 0 0 28 0M24 36v8M17 44h14"/></svg>';
  const device = field("Microphone", "select", mic),
    meter = studioNode(mic, "meter", "");
  meter.ariaLabel = "Niveau du son envoyé";
  meter.min = 0;
  meter.max = 1;
  meter.high = 0.85;
  const mixer = studioNode(bar, "div", "");
  mixer.className = "voice-mixer";
  function slider(title, min, max, value, apply) {
    const input = field(title, "range", mixer);
    input.min = min;
    input.max = max;
    input.value = value;
    const label = studioNode(input.parentElement, "span", "");
    input.oninput = () => {
      label.textContent = input.value + (min < 0 ? " dB" : " %");
      apply(+input.value);
    };
    input.oninput();
    return input;
  }
  const tune = (param, value) => {
    if (param && ctx) param.setTargetAtTime(value, ctx.currentTime, 0.03);
  };
  const volume = slider("Volume du micro", 0, 200, 100, (n) =>
      tune(gain?.gain, n / 100),
    ),
    low = slider("Graves", -12, 12, 0, (n) => tune(bass?.gain, n)),
    high = slider("Aigus", -12, 12, 0, (n) => tune(treble?.gain, n));
  command(mixer, "Réinitialiser le son", () => {
    for (const f of [volume, low, high]) {
      f.value = f === volume ? 100 : 0;
      f.oninput();
    }
  });

  const consent = field(
    "Intervenants informés et accord obtenu pour enregistrer",
    "checkbox",
    bar,
  );
  const tick = studioNode(bar, "p", "");
  const stopWarning = (e) => {
    if (work) {
      e.preventDefault();
      e.returnValue = "";
    }
  };
  window.addEventListener("beforeunload", stopWarning);

  async function openMic() {
    if (!navigator.mediaDevices?.getUserMedia)
      throw Error("Ouvrez le site en HTTPS ou sur localhost.");
    if (busy || opening) throw Error("Le microphone est déjà utilisé.");
    opening = true;
    try {
      release();
      const choice = device.value;
      ctx = new AudioContext({ sampleRate: 16000 });
      await ctx.resume();
      await ctx.audioWorklet.addModule("/admin/voice.js");
      stream = await navigator.mediaDevices.getUserMedia({
        audio: choice ? { deviceId: { exact: choice } } : true,
      });
      device.replaceChildren();
      for (const d of await navigator.mediaDevices.enumerateDevices())
        if (d.kind === "audioinput")
          device.add(new Option(d.label, d.deviceId));
      device.value = stream.getAudioTracks()[0].getSettings().deviceId;
      const raw = ctx.createMediaStreamSource(stream);
      bass = ctx.createBiquadFilter();
      bass.type = "lowshelf";
      bass.frequency.value = 180;
      treble = ctx.createBiquadFilter();
      treble.type = "highshelf";
      treble.frequency.value = 4000;
      gain = ctx.createGain();
      for (const f of [volume, low, high]) f.oninput();
      source = ctx.createDynamicsCompressor();
      source.threshold.value = -5;
      source.ratio.value = 16;
      source.knee.value = 2;
      source.attack.value = 0.003;
      raw.connect(bass).connect(treble).connect(gain).connect(source);
      const analyser = ctx.createAnalyser(),
        data = new Float32Array(2048),
        current = stream;
      source.connect(analyser);
      function level() {
        if (stream !== current) return;
        analyser.getFloatTimeDomainData(data);
        meter.value = Math.max(Math.max(...data), -Math.min(...data));
        requestAnimationFrame(level);
      }
      level();
      status.textContent = "Micro prêt · hors antenne";
    } catch (e) {
      release();
      throw e;
    } finally {
      opening = false;
    }
  }
  command(mic, "Autoriser / tester le micro", openMic);
  async function keepAwake() {
    if (!work || wake || document.hidden || !navigator.wakeLock) return;
    try {
      const lock = await navigator.wakeLock.request("screen");
      if (!work) return lock.release();
      wake = lock;
      lock.onrelease = () => {
        if (wake === lock) wake = null;
      };
    } catch {}
  }
  document.addEventListener("visibilitychange", keepAwake);
  document.addEventListener("section", (e) => {
    if (e.detail !== (podcast ? "podcasts" : "studio") && !busy && stream) {
      release();
      meter.value = 0;
      status.textContent = "Micro désactivé";
    }
  });

  const releaseButton = command(bar, "Libérer le micro", () => {
    if (!busy) {
      release();
      meter.value = 0;
      status.textContent = "Micro désactivé";
    }
  });
  const mute = command(bar, "Couper le micro", (b) => {
    const track = stream?.getAudioTracks()[0];
    if (!track) throw Error("Activez le micro");
    track.enabled = !track.enabled;
    b.textContent = track.enabled ? "Couper le micro" : "Réactiver le micro";
  });
  async function packet(bytes) {
    let raw = "";
    for (let i = 0; i < bytes.length; i += 8192)
      raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
    const body = { sequence: sequence++, chunk: btoa(raw) },
      url = path + "/" + id + "/packet";
    try {
      await request(url, "POST", body);
    } catch {
      await request(url, "POST", body);
    }
  }
  async function stop(error = false) {
    if (!work) return;
    const node = work;
    work = null;
    wake?.release().catch(() => {});
    wake = null;
    status.textContent = "Finalisation…";
    root.dataset.onair = "false";
    node.port.postMessage("stop");
    await Promise.race([
      new Promise((r) => (flush = r)),
      new Promise((r) => setTimeout(r, 1500)),
    ]);
    node.disconnect();
    release();
    await queue;
    try {
      const done = await request(path + "/" + id + "/stop", "POST", {
        failed: error || failed,
      });
      status.textContent =
        error || failed
          ? "Interruption · vérifiez le fichier"
          : done.file
            ? "Enregistrement prêt · réécoutez puis publiez."
            : "Direct terminé sans enregistrement";
      page = 1;
    } catch {
      status.textContent =
        "Fin non confirmée. Vérifiez la rediffusion dans l’historique.";
    } finally {
      id = null;
      busy = false;
      tick.textContent = "";
      meter.value = 0;
      device.disabled = false;
      consent.disabled = false;
      form.inert = false;
      startButton.hidden = false;
      releaseButton.hidden = false;
      endButton.hidden = true;
      consent.checked = false;
      mute.textContent = "Couper le micro";

      await reload();
    }
  }
  const startButton = command(
    bar,
    podcast ? "Lancer le direct et enregistrer" : "Démarrer le direct",
    async () => {
      if (podcast) {
        if (!form.reportValidity()) return;
        if (!consent.checked)
          throw Error(
            "Confirmez l’accord des intervenants avant l’enregistrement.",
          );
        if (!stream?.active) await openMic();
      }
      if (
        device.value &&
        device.value !== stream?.getAudioTracks()[0].getSettings().deviceId
      )
        throw Error("Testez le microphone sélectionné avant de démarrer");
      if (busy || !stream?.active)
        throw Error("Vérifiez le micro et le direct en cours");
      busy = true;
      try {
        await ctx.resume();
        const meta = await metadata();
        record = consent.checked;
        if (podcast && !record) throw Error("Accord requis");
        const node = new AudioWorkletNode(ctx, "voice");
        id = (await request(path, "POST", { mode: "live", record, meta })).id;
        if (!stream?.active) {
          await request(path + "/" + id + "/stop", "POST", { failed: true });
          throw Error("Microphone déconnecté");
        }
        work = node;
        root.dataset.onair = "true";
        startButton.hidden = true;
        endButton.hidden = false;
        releaseButton.hidden = true;
        device.disabled = true;
        consent.disabled = podcast;
        form.inert = true;
        keepAwake();
        sequence = pending = 0;
        failed = false;
        queue = Promise.resolve();
        started = Date.now();
        status.textContent = "Connexion…";
        node.port.onmessage = ({ data }) => {
          if (!data) return flush?.();
          if (failed) return;
          if (++pending > 10) {
            failed = true;
            stop(true);
            return;
          }
          queue = queue
            .then(async () => {
              if (!failed) {
                await packet(data);
                pending--;
                if (work)
                  status.textContent = record
                    ? "● EN DIRECT · Enregistrement en cours"
                    : "EN DIRECT";
              }
            })
            .catch(() => {
              failed = true;
              stop(true);
            });
        };
        source.connect(node);
        node.connect(ctx.destination);
        stream.getAudioTracks()[0].onended = () => stop(true);
      } catch (e) {
        busy = false;
        release();
        meter.value = 0;
        throw e;
      }
    },
  );
  startButton.dataset.live = "1";
  const endButton = command(bar, "Arrêter le direct", () => {
    if (work && confirm("Terminer la diffusion ?")) return stop();
  });
  endButton.hidden = true;
  if (!podcast)
    command(bar, "Enregistrement · démarrer / arrêter", async () => {
      if (!work || (!record && !consent.checked))
        throw Error("Direct et accord requis");
      await request(path + "/" + id + "/record", "POST", { record: !record });
      record = !record;
    });
  setInterval(async () => {
    if (!work) return;
    tick.textContent =
      new Date(Date.now() - started).toISOString().slice(11, 19) +
      " · " +
      (record ? "● Enregistrement" : "Sans enregistrement");
    try {
      const data = await request(path + "/status");
      info.textContent =
        data.audience +
        " auditeur(s) · " +
        (data.storage.used / 1048576).toFixed(1) +
        " Mo utilisés";
    } catch {
      status.textContent = "Connexion interrompue";
    }
  }, 2500);
  if (podcast) {
    bar.append(startButton, endButton);
    bar.insertBefore(mute, consent.parentElement);
    return reload();
  }
  const file = field("Podcast · audio court", "file", bar);
  file.accept = "audio/*";
  command(bar, "Importer le podcast", async () => {
    if (busy || !file.files.length || !consent.checked)
      throw Error("Fichier et autorisation nécessaires, studio libre");
    busy = true;
    if (file.files[0].size > 32 * 1024 * 1024) {
      busy = false;
      throw Error("Import limité à 32 Mo");
    }
    const decoder = new AudioContext({ sampleRate: 16000 });
    try {
      const audio = await decoder.decodeAudioData(
        await file.files[0].arrayBuffer(),
      );
      id = (
        await request(path, "POST", {
          mode: "import",
          record: true,
          meta: await metadata(),
        })
      ).id;
      sequence = 0;
      const samples = audio.getChannelData(0);
      for (let i = 0; i < samples.length; i += 120000) {
        await packet(
          Uint8Array.from(samples.subarray(i, i + 120000), (sample) => {
            const x =
                Math.min(32635, Math.round(Math.abs(sample) * 32768)) + 132,
              e = 24 - Math.clz32(x);
            return ~((sample < 0 ? 128 : 0) | (e << 4) | ((x >> (e + 3)) & 15));
          }),
        );
      }
      await request(path + "/" + id + "/stop", "POST", {});
      status.textContent = "Import terminé";
    } finally {
      decoder.close();
      busy = false;
      id = null;
      await reload();
    }
  });
  await reload();
}
