import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://YOUR_PROJECT_ID.supabase.co";
const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const esc = (str = "") =>
  String(str).replace(/[&<>"']/g, (m) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[m]));

const setStatus = (el, msg, isError = false) => {
  if (!el) return;
  el.textContent = msg;
  el.style.color = isError ? "#dc2626" : "#16a34a";
};

// 1. Load Approved Reviews + Average Rating
async function loadReviews() {
  const listEl = document.getElementById("ft-reviews-list");
  const summaryEl = document.getElementById("ft-rating-summary");
  if (!listEl) return;

  const { data, error } = await supabase
    .from("reviews")
    .select("reviewer_name, rating, comment, created_at")
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) {
    listEl.innerHTML = `<p>Reviews load nahi ho paaye.</p>`;
    return;
  }

  if (!data || data.length === 0) {
    if (summaryEl) summaryEl.textContent = "Abhi koi approved review nahi hai.";
    listEl.innerHTML = `<p>Pehla review aap dein.</p>`;
    return;
  }

  const avg = (data.reduce((s, r) => s + Number(r.rating || 0), 0) / data.length).toFixed(1);
  if (summaryEl) summaryEl.textContent = `Rating: ${avg} / 5 (${data.length} verified reviews)`;

  listEl.innerHTML = data
    .map(
      (r) => `
      <article class="ft-review-card">
        <div class="ft-review-top">
          <strong>${esc(r.reviewer_name)}</strong>
          <span>${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</span>
        </div>
        <p>${esc(r.comment)}</p>
      </article>`
    )
    .join("");
}

// 2. Review Form Submit
const reviewForm = document.getElementById("ft-review-form");
if (reviewForm) {
  reviewForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const statusEl = document.getElementById("ft-review-status");
    const hp = reviewForm.querySelector('[name="website"]')?.value;
    if (hp) return; // bot trap

    const reviewer_name = reviewForm.reviewer_name.value.trim();
    const rating = Number(reviewForm.rating.value);
    const comment = reviewForm.comment.value.trim();

    const { error } = await supabase
      .from("reviews")
      .insert([{ reviewer_name, rating, comment }]);

    if (error) return setStatus(statusEl, "Submit nahi ho saka. Dobara try karein.", true);
    reviewForm.reset();
    setStatus(statusEl, "Thank you! Approval ke baad review sabko dikhega.");
  });
}

// 3. Contact Form Submit (Private DB save)
const contactForm = document.getElementById("ft-contact-form");
if (contactForm) {
  contactForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const statusEl = document.getElementById("ft-contact-status");
    const hp = contactForm.querySelector('[name="website"]')?.value;
    if (hp) return;

    const payload = {
      full_name: contactForm.full_name.value.trim(),
      email: contactForm.email.value.trim(),
      phone: contactForm.phone.value.trim() || null,
      message: contactForm.message.value.trim()
    };

    const { error } = await supabase.from("contact_messages").insert([payload]);
    if (error) return setStatus(statusEl, "Message send nahi hua.", true);
    contactForm.reset();
    setStatus(statusEl, "Message receive ho gaya hai. Hum jald contact karenge.");
  });
}

// 4. Registration Form Submit (Private DB save)
const regForm = document.getElementById("ft-register-form");
if (regForm) {
  regForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const statusEl = document.getElementById("ft-register-status");
    const hp = regForm.querySelector('[name="website"]')?.value;
    if (hp) return;

    const payload = {
      full_name: regForm.full_name.value.trim(),
      email: regForm.email.value.trim(),
      phone: regForm.phone.value.trim(),
      interest: regForm.interest.value.trim()
    };

    const { error } = await supabase.from("registrations").insert([payload]);
    if (error) return setStatus(statusEl, "Registration fail ho gayi.", true);
    regForm.reset();
    setStatus(statusEl, "Registration complete ho gayi.");
  });
}

loadReviews();