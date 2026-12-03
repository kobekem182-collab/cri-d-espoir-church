"use strict";
document.addEventListener("DOMContentLoaded", () => {
  const get = id => document.getElementById(id);
  const element = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  const fields = form => Object.fromEntries(new FormData(form));
  const search = get("member-search");
  const memberStatus = get("member-status");
  const serviceStatus = get("service-status");
  const checkIn = get("check-in");
  const radioForm = get("radio-form");
  const radioStatus = get("radio-status");
  const stopButton = get("radio-stop");
  const profileNames = { oldMember: "Membre existant", newMember: "Nouveau membre", visitor: "Visiteur", department: "Demande de service" };
  const labels = {
    phone: "Téléphone", email: "Courriel", address: "Adresse", commune: "Commune", gender: "Sexe",
    memberNumber: "Numéro de membre", birthDate: "Naissance", joinDate: "Date d’adhésion",
    firstVisitDate: "Première visite", invitedBy: "Invitation", department: "Département",
    desiredDepartment: "Département souhaité", function: "Fonction", familyDetails: "Famille",
    familyCount: "Proches à l’église", motivation: "Motivation", goals: "Projets", location: "Adresse",
    visitType: "Participation", followUp: "Suivi", returnIntent: "Intention de revenir", skills: "Compétences", experience: "Expérience",
    availability: "Disponibilités"
  };
  async function findMembers() {
    const members = await churchRequest("/api/admin/registrations?" + new URLSearchParams(fields(search)));
    memberStatus.textContent = members.length ? members.length + " résultat(s)" : "Aucun dossier trouvé.";
    get("member-results").replaceChildren(...members.map(member => {
      const card = element("details", "", "publication-card");
      card.append(element("summary", member.details.fullName), element("p", profileNames[member.kind], "muted"));
      for (const [key, value] of Object.entries(member.details)) {
        if (value && labels[key]) card.append(element("p", labels[key] + " · " + value));
      }
      if (member.kind === "visitor") card.append(element("p", member.details.phoneVerified ? "Téléphone vérifié par SMS" : "Téléphone déclaré", "muted"));
      if (member.kind === "oldMember" || member.kind === "newMember") {
        const button = element("button", "Utiliser pour un pointage", "secondary-button");
        button.onclick = () => {
          checkIn.elements.token.value = member.token;
          document.querySelector('[data-section="attendance"]').click();
        };
        card.append(button);
      }
      return card;
    }));
  }
  search.onsubmit = event => {
    event.preventDefault();
    findMembers().catch(error => { memberStatus.textContent = error.message; });
  };
  const camera = get("scan-camera");
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  const scanButton = get("scan-start");
  let stream;
  function stopScan() {
    stream?.getTracks().forEach(track => track.stop());
    stream = null;
    camera.hidden = true;
    scanButton.textContent = "Scanner avec la caméra";
  }
  function decode(source, width, height) {
    const scale = Math.min(1, 1000 / Math.max(width, height));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    return jsQR(pixels.data, pixels.width, pixels.height)?.data;
  }
  async function readToken(token) {
    if (!/^[a-f0-9]{36}$/i.test(token || "")) throw new Error("Ce QR ne correspond pas à un code membre.");
    search.elements.q.value = token;
    search.elements.kind.value = "";
    await findMembers();
  }
  scanButton.onclick = async () => {
    if (stream) return stopScan();
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      camera.srcObject = stream;
      camera.hidden = false;
      await camera.play();
      scanButton.textContent = "Fermer la caméra";
      const capture = () => {
        if (!stream) return;
        const token = camera.videoWidth && decode(camera, camera.videoWidth, camera.videoHeight);
        if (token) {
          stopScan();
          readToken(token).catch(error => { memberStatus.textContent = error.message; });
        } else setTimeout(capture, 150);
      };
      capture();
    } catch {
      stopScan();
      memberStatus.textContent = "Caméra indisponible. Vous pouvez importer une photo du QR.";
    }
  };
  get("scan-file").onchange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      const image = await createImageBitmap(file);
      const token = decode(image, image.width, image.height);
      image.close();
      await readToken(token);
    } catch (error) {
      memberStatus.textContent = error.message;
    } finally {
      event.target.value = "";
    }
  };

  async function loadServices() {
    const services = await churchRequest("/api/admin/services");
    const previous = checkIn.elements.service.value;
    checkIn.elements.service.replaceChildren(...services.map(item => new Option(item.title + " · " + item.team, item.id)));
    if (services.some(item => item.id === previous)) checkIn.elements.service.value = previous;
    const chart = get("service-chart");
    const max = Math.max(1, ...services.map(item => item.arrivals));
    chart.replaceChildren(...services.map(item => {
      const card = element("article", "", "publication-card chart-row");
      card.append(element("h3", item.title + " · " + item.team), element("p",
        new Date(item.starts).toLocaleString("fr") + " → " + new Date(item.ends).toLocaleString("fr"), "muted"));
      for (const [label, count] of [["Arrivées", item.arrivals], ["Départs", item.departures]]) {
        const row = element("label", label + " · " + count);
        const bar = element("meter");
        bar.max = max;
        bar.value = count;
        row.append(bar);
        card.append(row);
      }
      const details = element("details");
      details.append(element("summary", "Voir les pointages"));
      details.addEventListener("toggle", async () => {
        if (!details.open) return;
        const list = element("ul");
        try {
          const people = await churchRequest("/api/admin/services/" + item.id + "/attendance");
          list.append(...people.map(person => element("li", person.fullName + " · " +
            new Date(person.arrival).toLocaleTimeString("fr") + (person.departure ? " → " + new Date(person.departure).toLocaleTimeString("fr") : ""))));
          if (!people.length) list.append(element("li", "Aucun pointage."));
        } catch (error) {
          list.append(element("li", error.message));
        }
        details.querySelector("ul")?.remove();
        details.append(list);
      });
      card.append(details);
      return card;
    }));
    if (!services.length) chart.append(element("p", "Aucun culte planifié.", "empty-state"));
  }
  get("service-form").onsubmit = async event => {
    event.preventDefault();
    const form = event.target;
    const item = fields(form);
    try {
      item.starts = new Date(item.starts).toISOString();
      item.ends = new Date(item.ends).toISOString();
      await churchRequest("/api/admin/services", "POST", item);
      form.reset();
      serviceStatus.textContent = "Culte planifié.";
      await loadServices();
    } catch (error) { serviceStatus.textContent = error.message; }
  };
  checkIn.onsubmit = async event => {
    event.preventDefault();
    try {
      await churchRequest("/api/attendance", "POST", fields(checkIn));
      serviceStatus.textContent = "Pointage enregistré.";
      await loadServices();
    } catch (error) { serviceStatus.textContent = error.message; }
  };

  async function loadReplays() {
    const { replays } = await churchRequest("/api/radio");
    get("radio-replays").replaceChildren(...replays.map(item => {
      const card = element("article", "", "publication-card");
      const player = element("audio");
      player.controls = true;
      player.preload = "none";
      player.src = "/api/radio/replays/" + item.id;
      card.append(element("h3", item.title), player);
      return card;
    }));
  }
  radioForm.onsubmit = async event => {
    event.preventDefault();
    const startButton = radioForm.querySelector('[type="submit"], button');
    startButton.disabled = true;
    let microphone;
    let id;
    try {
      const mimeType = "audio/webm;codecs=opus";
      if (!window.MediaRecorder?.isTypeSupported(mimeType)) throw new Error("Utilisez un navigateur compatible avec l’enregistrement WebM.");
      microphone = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(microphone, { mimeType });
      ({ id } = await churchRequest("/api/admin/radio", "POST", fields(radioForm)));
      let queue = Promise.resolve();
      let failure;
      recorder.ondataavailable = ({ data }) => {
        if (data.size && !failure) queue = queue.then(() =>
          churchRequest("/api/admin/radio/" + id + "/chunk", "POST", data)).catch(error => {
          failure = error;
          if (recorder.state !== "inactive") recorder.stop();
        });
      };
      recorder.onstop = async () => {
        microphone.getTracks().forEach(track => track.stop());
        stopButton.disabled = true;
        await queue;
        try {
          await churchRequest("/api/admin/radio/" + id, "DELETE");
          if (failure) throw failure;
          radioStatus.textContent = "Émission terminée.";
          await loadReplays();
        } catch (error) { radioStatus.textContent = error.message; }
        startButton.disabled = false;
      };
      recorder.start(1000);
      stopButton.disabled = false;
      stopButton.onclick = () => recorder.stop();
      radioStatus.textContent = "Microphone actif · émission en direct";
    } catch (error) {
      microphone?.getTracks().forEach(track => track.stop());
      if (id) await churchRequest("/api/admin/radio/" + id, "DELETE").catch(() => {});
      startButton.disabled = false;
      radioStatus.textContent = error.message;
    }
  };
  document.addEventListener("church-section", ({ detail }) => {
    if (detail !== "members") stopScan();
    if (detail === "members") findMembers().catch(error => { memberStatus.textContent = error.message; });
    if (detail === "attendance") loadServices().catch(error => { serviceStatus.textContent = error.message; });
    if (detail === "radio") loadReplays().catch(error => { radioStatus.textContent = error.message; });
  });
});
