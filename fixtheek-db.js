import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://pjaqdcyscnrkmxuthudi.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_ynpBITw0fO6uNxMbaFA9lw_mOGiQ4ua";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const esc = (s = "") =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

export async function loadPublicReviews() {
  const listTargets = document.querySelectorAll("[data-ft-reviews-list]");
  const avgTargets = document.querySelectorAll("[data-ft-avg]");

  const { data, error } = await supabase
    .from("reviews")
    .select("reviewer_name, rating, comment, created_at")
    .eq("is_approved", true)
    .order("created_at", { ascending: false });

  if (error || !data) return;

  window.__ftApprovedReviews = data;
  if (typeof renderReviews === "function") {
    renderReviews();
  }

  const avg = data.length
    ? (data.reduce((sum, r) => sum + Number(r.rating || 0), 0) / data.length).toFixed(1)
    : "0.0";

  avgTargets.forEach((el) => {
    el.textContent = avg;
  });

  if (!listTargets.length) return;

  const html = data
    .map(
      (r) => `
      <div class="review-card">
        <div class="review-author">${esc(r.reviewer_name)}</div>
        <div class="review-stars">${"★".repeat(Number(r.rating || 5))}${"☆".repeat(5 - Number(r.rating || 5))}</div>
        <p>${esc(r.comment)}</p>
      </div>`
    )
    .join("");

  listTargets.forEach((el) => {
    el.innerHTML = html;
  });
}

document.addEventListener("click", (e) => {
  const star = e.target.closest("[data-rating], [data-value], [data-star]");
  if (!star) return;
  const form = star.closest('form[data-ft-form="review"]');
  if (!form) return;
  const val = Number(star.dataset.rating || star.dataset.value || star.dataset.star || 5);
  form.dataset.rating = String(val);
});

document.addEventListener("submit", async (e) => {
  const form = e.target;
  if (!(form instanceof HTMLFormElement)) return;
  const type = form.dataset.ftForm;
  if (!type) return;

  e.preventDefault();
  e.stopImmediatePropagation();

  const fd = new FormData(form);
  const statusEl = form.querySelector("[data-ft-status]") || form.querySelector("#feedbackStatus");
  const setStatus = (msg) => {
    if (statusEl) statusEl.textContent = msg;
  };

  if (type === "review") {
    const reviewer_name = String(
      fd.get("reviewer_name") || fd.get("name") || form.querySelector("#reviewerName")?.value || ""
    ).trim();
    const role = String(fd.get("role") || form.querySelector("#reviewerRole")?.value || "").trim();
    const rawComment = String(
      fd.get("comment") ||
        fd.get("message") ||
        form.querySelector("#feedbackMessage")?.value ||
        form.querySelector("#reviewComment")?.value ||
        ""
    ).trim();
    const rating = Number(form.dataset.rating || fd.get("rating") || 5);
    const comment = role ? `${rawComment} — (${role})` : rawComment;

    setStatus("Submitting...");
    const { error } = await supabase.from("reviews").insert({
      reviewer_name,
      rating,
      comment,
      is_approved: true,
    });

    if (error) return setStatus(`Error: ${error.message}`);
    form.reset();
    delete form.dataset.rating;
    setStatus("Review posted.");
    await loadPublicReviews();
    return;
  }

  if (type === "contact") {
    const full_name = String(
      fd.get("full_name") || fd.get("name") || form.querySelector("#name")?.value || ""
    ).trim();
    const email = String(fd.get("email") || form.querySelector("#email")?.value || "").trim();
    const phone = String(fd.get("phone") || form.querySelector("#phone")?.value || "").trim() || null;
    const service = String(fd.get("service") || form.querySelector("#service")?.value || "").trim();
    const rawMsg = String(
      fd.get("message") || form.querySelector("#message")?.value || ""
    ).trim();
    const message = service ? `[${service}] ${rawMsg}` : rawMsg;

    setStatus("Sending...");
    const { error } = await supabase.from("contact_messages").insert({
      full_name,
      email,
      phone,
      message,
    });

    if (error) return setStatus(`Error: ${error.message}`);
    form.reset();
    setStatus("Message sent privately.");
    return;
  }

  if (type === "registration") {
    setStatus("Saving...");
    const { error } = await supabase.from("registrations").insert({
      full_name: String(fd.get("full_name") || fd.get("name") || "").trim(),
      email: String(fd.get("email") || "").trim(),
      phone: String(fd.get("phone") || "").trim(),
      interest: String(fd.get("interest") || fd.get("service") || "").trim(),
    });

    if (error) return setStatus(`Error: ${error.message}`);
    form.reset();
    setStatus("Registration saved privately.");
  }
});

loadPublicReviews();