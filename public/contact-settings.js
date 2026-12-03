"use strict";
churchRequest("/api/contact").then(({ email, phones }) => {
  const cards = document.querySelectorAll(".contact-number-card");
  const floating = document.querySelectorAll(".floating-contact-item");
  phones.forEach((phone, index) => {
    const card = cards[index];
    const item = floating[index];
    card.hidden = item.hidden = !phone;
    if (!phone) return;
    const number = phone.replace(/[^+\d]/g, "");
    card.querySelector("p").textContent = phone;
    item.querySelector("strong").textContent = phone;
    item.querySelector('a[href^="tel:"]').href = "tel:" + number;
    item.querySelector('a[href^="sms:"]').href = "sms:" + number;
    item.querySelector('a[href^="https://wa.me/"]').href = "https://wa.me/" + number.slice(1);
  });
  const emailRow = document.getElementById("published-email");
  if (email) {
    const link = emailRow.querySelector("a");
    link.href = "mailto:" + email;
    link.textContent = email;
    emailRow.hidden = false;
    document.querySelector(".contact-information-pending").hidden = true;
  }
}).catch(console.warn);
