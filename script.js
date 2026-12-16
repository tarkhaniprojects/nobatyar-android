
"use strict";

const $ = (selector) => document.querySelector(selector);
const $all = (selector) => [...document.querySelectorAll(selector)];

const STORAGE_KEY = "nobatyar_appointments_v1";
const TRIAL_KEY = "nobatyar_trial_started_v1";

let appointments = [];
let editingId = null;

// بارگذاری اطلاعات ذخیره‌شده
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  appointments = Array.isArray(saved) ? saved : [];
} catch {
  appointments = [];
}

// تبدیل اعداد به فارسی
function persianDigits(value) {
  return String(value).replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[d]);
}

// جلوگیری از ورود کد HTML ناخواسته
function safeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[ch]);
}

// تاریخ شمسی امروز
function getPersianDate(date = new Date()) {
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
  }).format(date);
}

if ($("#todayDate")) {
  $("#todayDate").textContent = getPersianDate();
}
if ($("#todayChip")) {
  $("#todayChip").textContent = getPersianDate();
}

// ذخیره نوبت‌ها
function saveAppointments() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appointments));
}

// پیام اطلاع‌رسانی
function showToast(message) {
  const toast = $("#toast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}

// دوره آزمایشی هفت روزه
let trialStarted = Number(localStorage.getItem(TRIAL_KEY));

if (!trialStarted) {
  trialStarted = Date.now();
  localStorage.setItem(TRIAL_KEY, String(trialStarted));
}

function refreshTrial() {
  const duration = 7 * 24 * 60 * 60 * 1000;
  const remaining = Math.max(0, duration - (Date.now() - trialStarted));
  const days = Math.ceil(remaining / (24 * 60 * 60 * 1000));

  if ($("#trialDays")) {
    $("#trialDays").textContent = persianDigits(days);
  }

  if (remaining <= 0) {
    if ($("#trialText")) {
      $("#trialText").textContent = "دوره آزمایشی به پایان رسیده است.";
    }

    if ($("#trialBanner")) {
      $("#trialBanner").classList.add("trial-ended");
    }

    if ($("#trialInfo")) {
      $("#trialInfo").textContent = "فعال‌سازی نسخه پولی";
    }
  }
}

refreshTrial();

// نام صفحات
const pageNames = {
  dashboard: "داشبورد",
  appointments: "نوبت‌ها",
  customers: "مشتریان",
  services: "خدمات",
  schedule: "ساعات کاری",
  reports: "گزارش‌ها",
  settings: "تنظیمات"
};

// نمایش صفحات
function showPage(page) {
  const isDashboard = page === "dashboard";
  const isAppointments = page === "appointments";

  if ($("#dashboardPage")) {
    $("#dashboardPage").classList.toggle("hidden", !isDashboard);
  }

  if ($("#appointmentsPage")) {
    $("#appointmentsPage").classList.toggle("hidden", !isAppointments);
  }

  if ($("#placeholderPage")) {
    $("#placeholderPage").classList.toggle(
      "hidden",
      isDashboard || isAppointments
    );
  }

  if ($("#pageTitle")) {
    $("#pageTitle").textContent = pageNames[page] || "داشبورد";
  }

  if (!isDashboard && !isAppointments && $("#placeholderTitle")) {
    $("#placeholderTitle").textContent =
      `بخش ${pageNames[page] || ""} در حال آماده‌سازی است`;
  }

  $all(".nav-link").forEach(link => {
    link.classList.toggle("active", link.dataset.page === page);
  });

  if ($("#sidebar")) {
    $("#sidebar").classList.remove("open");
  }

  if (isAppointments) {
    renderAllAppointments();
  }
}

// اتصال منوها
$all(".nav-link").forEach(link => {
  link.addEventListener("click", event => {
    event.preventDefault();
    showPage(link.dataset.page);
  });
});

$all("[data-page-link]").forEach(link => {
  link.addEventListener("click", event => {
    event.preventDefault();
    showPage(link.dataset.pageLink);
  });
});

if ($("#backDashboard")) {
  $("#backDashboard").addEventListener("click", () => {
    showPage("dashboard");
  });
}

if ($("#menuToggle")) {
  $("#menuToggle").addEventListener("click", () => {
    if ($("#sidebar")) $("#sidebar").classList.toggle("open");
  });
}

// پنجره ثبت نوبت
const modal = $("#appointmentModal");

// عناصر تقویم
const calendar = $("#persianCalendar");
const dateInput = $("#date");
const calendarTitle = $("#calendarTitle");
const calendarDays = $("#calendarDays");

function openModal(appointment = null) {
  editingId = appointment ? appointment.id : null;

  if ($("#appointmentForm")) {
    $("#appointmentForm").reset();
  }

  if (appointment) {
    const form = $("#appointmentForm");

    const setField = (name, value) => {
      const field =
        form.querySelector(`[name="${name}"]`) ||
        form.querySelector(`#${name}`);

      if (field) field.value = value ?? "";
    };

    setField("customer", appointment.customer);
    setField("date", appointment.date);
    setField("service", appointment.service);
    setField("price", appointment.price);

    const [hour, minute] = String(appointment.time || "").split(":");

    if ($("#hourSelect")) $("#hourSelect").value = hour || "";
    if ($("#minuteSelect")) $("#minuteSelect").value = minute || "";

    updateSelectedTime();
  }

  if (modal) modal.classList.remove("hidden");
}

function closeModal() {
  if (modal) modal.classList.add("hidden");
  if (calendar) calendar.classList.add("hidden");
  editingId = null;
}

if ($("#newAppointmentBtn")) {
  $("#newAppointmentBtn").addEventListener("click", () => openModal());
}

if ($("#quickNew")) {
  $("#quickNew").addEventListener("click", () => openModal());
}

if ($("#appointmentsNewBtn")) {
  $("#appointmentsNewBtn").addEventListener("click", () => openModal());
}

if ($("#closeModal")) {
  $("#closeModal").addEventListener("click", closeModal);
}

if ($("#cancelModal")) {
  $("#cancelModal").addEventListener("click", closeModal);
}

if (modal) {
  modal.addEventListener("click", event => {
    if (event.target === modal) closeModal();
  });
}

// ثبت و ویرایش نوبت
if ($("#appointmentForm")) {
  $("#appointmentForm").addEventListener("submit", event => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);

    const customer = String(formData.get("customer") || "").trim();
    const date = String(formData.get("date") || "").trim();
    const service = String(formData.get("service") || "").trim();
    const time = String(formData.get("time") || "");
    const price = Number(formData.get("price") || 0);

    if (!customer || !date || !service || !time) {
      showToast("لطفاً اطلاعات ضروری را کامل کنید.");
      return;
    }

    const oldAppointment = appointments.find(
      item => item.id === editingId
    );

    const appointment = {
      id: editingId || Date.now(),
      customer,
      date,
      time,
      service,
      price,
      status: oldAppointment?.status || "waiting"
    };

    if (editingId) {
      appointments = appointments.map(item =>
        item.id === editingId ? appointment : item
      );

      showToast("نوبت با موفقیت ویرایش شد.");
    } else {
      appointments.push(appointment);
      showToast("نوبت با موفقیت ثبت شد.");
    }

    saveAppointments();
    renderAllAppointments();
    renderTodayAppointments();
    updateStats();

    event.currentTarget.reset();
    closeModal();
  });
}

// وضعیت نوبت
function statusLabel(status) {
  const labels = {
    waiting: "در انتظار",
    confirmed: "تأییدشده",
    done: "تکمیل‌شده",
    cancelled: "لغوشده"
  };

  return labels[status] || "در انتظار";
}

function statusClass(status) {
  return {
    waiting: "waiting",
    confirmed: "confirmed",
    done: "done",
    cancelled: "waiting"
  }[status] || "waiting";
}

// ساخت ردیف نوبت
function createAppointmentHTML(item, withActions = false) {
  const actions = withActions ? `
    <div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:10px">
      <button class="secondary-button" data-edit="${item.id}">
        ویرایش
      </button>

      <select data-status="${item.id}" aria-label="وضعیت نوبت">
        <option value="waiting" ${item.status === "waiting" ? "selected" : ""}>در انتظار</option>
        <option value="confirmed" ${item.status === "confirmed" ? "selected" : ""}>تأییدشده</option>
        <option value="done" ${item.status === "done" ? "selected" : ""}>تکمیل‌شده</option>
        <option value="cancelled" ${item.status === "cancelled" ? "selected" : ""}>لغوشده</option>
      </select>

      <button class="secondary-button" data-delete="${item.id}">
        حذف
      </button>
    </div>
  ` : "";

  return `
    <div class="appointment-row" style="display:block">
      <div style="display:grid;grid-template-columns:48px 10px 36px minmax(70px,1fr) auto;align-items:center;gap:10px">
        <div class="time">${safeText(item.time)}</div>

        <div class="timeline-dot green-dot"></div>

        <div class="customer-avatar green-bg">
          ${safeText((item.customer || "?").charAt(0))}
        </div>

        <div class="customer-info">
          <strong>${safeText(item.customer)}</strong>
          <span>${safeText(item.service)} · ${safeText(item.date)}</span>
        </div>

        <div class="appointment-meta">
          <strong>${persianDigits(Number(item.price || 0).toLocaleString("en-US"))} تومان</strong>
          <span class="status ${statusClass(item.status)}">
            ${statusLabel(item.status)}
          </span>
        </div>
      </div>

      ${actions}
    </div>
  `;
}

// تبدیل تاریخ برای مقایسه
function normalizeDate(value) {
  return String(value || "")
    .replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    .replace(/-/g, "/")
    .replace(/\s/g, "");
}

// تاریخ شمسی امروز برای مقایسه
function todayJalali() {
  const parts = new Intl.DateTimeFormat("en-US-u-ca-persian", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());

  const year = parts.find(p => p.type === "year").value;
  const month = parts.find(p => p.type === "month").value;
  const day = parts.find(p => p.type === "day").value;

  return `${year}/${month.padStart(2, "0")}/${day.padStart(2, "0")}`;
}

// نمایش نوبت‌های امروز
function renderTodayAppointments() {
  const list = $("#appointmentList");
  if (!list) return;

  const today = normalizeDate(todayJalali());

  const todayItems = appointments.filter(item =>
    normalizeDate(item.date) === today
  );

  if (!todayItems.length) {
    list.innerHTML = '<p>برای امروز نوبتی ثبت نشده است.</p>';
    return;
  }

  list.innerHTML = [...todayItems]
    .sort((a, b) => a.time.localeCompare(b.time))
    .map(item => createAppointmentHTML(item))
    .join("");
}

// نمایش همه نوبت‌ها
function renderAllAppointments() {
  const list = $("#allAppointmentsList");
  if (!list) return;

  const search = ($("#appointmentSearch")?.value || "")
    .trim()
    .toLocaleLowerCase("fa");

  const filtered = appointments.filter(item =>
    String(item.customer || "")
      .toLocaleLowerCase("fa")
      .includes(search)
  );

  if (!filtered.length) {
    list.innerHTML = search
      ? '<p style="text-align:center;padding:25px">نوبتی با این نام پیدا نشد.</p>'
      : '<p style="text-align:center;padding:25px">هنوز نوبتی ثبت نشده است.</p>';

    return;
  }

  filtered.sort((a, b) => {
    const dateCompare = normalizeDate(b.date)
      .localeCompare(normalizeDate(a.date));

    return dateCompare || b.time.localeCompare(a.time);
  });

  list.innerHTML = filtered
    .map(item => createAppointmentHTML(item, true))
    .join("");
}

// جست‌وجو
if ($("#appointmentSearch")) {
  $("#appointmentSearch").addEventListener("input", renderAllAppointments);
}

// عملیات ویرایش و حذف
if ($("#allAppointmentsList")) {
  $("#allAppointmentsList").addEventListener("click", event => {
    const editButton = event.target.closest("[data-edit]");
    const deleteButton = event.target.closest("[data-delete]");

    if (editButton) {
      const item = appointments.find(
        a => String(a.id) === editButton.dataset.edit
      );

      if (item) openModal(item);
    }

    if (deleteButton) {
      const id = deleteButton.dataset.delete;

      if (!confirm("آیا از حذف این نوبت مطمئن هستید؟")) return;

      appointments = appointments.filter(
        a => String(a.id) !== id
      );

      saveAppointments();
      renderAllAppointments();
      renderTodayAppointments();
      updateStats();

      showToast("نوبت حذف شد.");
    }
  });

  // تغییر وضعیت
  $("#allAppointmentsList").addEventListener("change", event => {
    const select = event.target.closest("[data-status]");
    if (!select) return;

    const item = appointments.find(
      a => String(a.id) === select.dataset.status
    );

    if (!item) return;

    item.status = select.value;

    saveAppointments();
    renderAllAppointments();
    renderTodayAppointments();
    updateStats();

    showToast("وضعیت نوبت تغییر کرد.");
  });
}

// به‌روزرسانی آمار داشبورد
function updateStats() {
  const today = normalizeDate(todayJalali());

  const todayItems = appointments.filter(item =>
    normalizeDate(item.date) === today
  );

  const waiting = appointments.filter(item =>
    item.status === "waiting"
  );

  const customers = new Set(
    appointments.map(item => item.customer).filter(Boolean)
  );

  const income = todayItems
    .filter(item => item.status === "done")
    .reduce((sum, item) => sum + Number(item.price || 0), 0);

  const cards = $all(
    "#dashboardPage .stats-grid .stat-card .stat-value"
  );

  if (cards[0]) {
    cards[0].textContent = persianDigits(todayItems.length);
  }

  if (cards[1]) {
    cards[1].textContent = persianDigits(waiting.length);
  }

  if (cards[2]) {
    cards[2].textContent = persianDigits(customers.size);
  }

  if (cards[3]) {
    cards[3].textContent =
      persianDigits(income.toLocaleString("en-US"));
  }

  const navCount = $(".nav-count");

  if (navCount) {
    navCount.textContent = persianDigits(appointments.length);
  }
}

// انتخاب ساعت و دقیقه
const hourSelect = $("#hourSelect");
const minuteSelect = $("#minuteSelect");
const timeInput = $("#time");

if (hourSelect && hourSelect.options.length <= 1) {
  for (let hour = 0; hour < 24; hour++) {
    const value = String(hour).padStart(2, "0");
    const option = document.createElement("option");

    option.value = value;
    option.textContent = value;

    hourSelect.appendChild(option);
  }
}

if (minuteSelect && minuteSelect.options.length <= 1) {
  [0, 15, 30, 45].forEach(minute => {
    const value = String(minute).padStart(2, "0");
    const option = document.createElement("option");

    option.value = value;
    option.textContent = value;

    minuteSelect.appendChild(option);
  });
}

function updateSelectedTime() {
  if (!hourSelect || !minuteSelect || !timeInput) return;

  timeInput.value =
    hourSelect.value && minuteSelect.value
      ? `${hourSelect.value}:${minuteSelect.value}`
      : "";
}

if (hourSelect) {
  hourSelect.addEventListener("change", updateSelectedTime);
}

if (minuteSelect) {
  minuteSelect.addEventListener("change", updateSelectedTime);
}

// ==================================
// تقویم شمسی ایرانی
// ==================================

let calendarDate = new Date();
calendarDate.setHours(12, 0, 0, 0);

function getJalaliParts(date) {
  const parts = new Intl.DateTimeFormat("en-US-u-ca-persian", {
    year: "numeric",
    month: "numeric",
    day: "numeric"
  }).formatToParts(date);

  return {
    year: Number(parts.find(p => p.type === "year").value),
    month: Number(parts.find(p => p.type === "month").value),
    day: Number(parts.find(p => p.type === "day").value)
  };
}

function jalaliDateString(date) {
  const parts = getJalaliParts(date);

  return [
    String(parts.year).padStart(4, "0"),
    String(parts.month).padStart(2, "0"),
    String(parts.day).padStart(2, "0")
  ].join("/");
}

function renderPersianCalendar() {
  if (!calendar || !calendarTitle || !calendarDays) return;

  const currentParts = getJalaliParts(calendarDate);

  const monthStart = new Date(calendarDate);
  monthStart.setDate(monthStart.getDate() - currentParts.day + 1);

  calendarTitle.textContent = new Intl.DateTimeFormat(
    "fa-IR-u-ca-persian",
    {
      year: "numeric",
      month: "long"
    }
  ).format(monthStart);

  const firstWeekday = (monthStart.getDay() + 1) % 7;

  const gridStart = new Date(monthStart);
  gridStart.setDate(gridStart.getDate() - firstWeekday);

  const today = jalaliDateString(new Date());
  const selected = normalizeDate(dateInput?.value || "");

  let html = "";

  for (let i = 0; i < 42; i++) {
    const dayDate = new Date(gridStart);
    dayDate.setDate(gridStart.getDate() + i);

    const dayParts = getJalaliParts(dayDate);
    const dateValue = jalaliDateString(dayDate);

    const isCurrentMonth =
      dayParts.month === currentParts.month &&
      dayParts.year === currentParts.year;

    const classes = ["calendar-day"];

    if (!isCurrentMonth) classes.push("other-month");
    if (dateValue === today) classes.push("today");
    if (normalizeDate(dateValue) === selected) classes.push("selected");

    html += `
      <button
        type="button"
        class="${classes.join(" ")}"
        data-date="${dateValue}"
      >${persianDigits(dayParts.day)}</button>
    `;
  }

  calendarDays.innerHTML = html;
}

// باز و بسته کردن تقویم
function openPersianCalendar() {
  if (!calendar || !dateInput) return;

  calendarDate = new Date();
  calendarDate.setHours(12, 0, 0, 0);

  calendar.classList.remove("hidden");
  renderPersianCalendar();
}

if (dateInput && calendar) {
  dateInput.addEventListener("click", openPersianCalendar);
  dateInput.addEventListener("focus", openPersianCalendar);
}

// ماه قبل
if ($("#prevMonth")) {
  $("#prevMonth").addEventListener("click", () => {
    const parts = getJalaliParts(calendarDate);

    const monthStart = new Date(calendarDate);
    monthStart.setDate(monthStart.getDate() - parts.day + 1);
    monthStart.setMonth(monthStart.getMonth() - 1);

    calendarDate = monthStart;
    renderPersianCalendar();
  });
}

// ماه بعد
if ($("#nextMonth")) {
  $("#nextMonth").addEventListener("click", () => {
    const parts = getJalaliParts(calendarDate);

    const monthStart = new Date(calendarDate);
    monthStart.setDate(monthStart.getDate() - parts.day + 1);
    monthStart.setMonth(monthStart.getMonth() + 1);

    calendarDate = monthStart;
    renderPersianCalendar();
  });
}

// انتخاب روز
if (calendarDays) {
  calendarDays.addEventListener("click", event => {
    const dayButton = event.target.closest("[data-date]");

    if (!dayButton || !dateInput) return;

    dateInput.value = persianDigits(dayButton.dataset.date);
    calendar.classList.add("hidden");
  });
}

// بستن تقویم با کلیک بیرون آن
document.addEventListener("click", event => {
  if (!calendar || calendar.classList.contains("hidden")) return;

  const insideCalendar = calendar.contains(event.target);
  const onDateInput = dateInput && dateInput.contains(event.target);

  if (!insideCalendar && !onDateInput) {
    calendar.classList.add("hidden");
  }
});

// راهنما
if ($("#helpLink")) {
  $("#helpLink").addEventListener("click", event => {
    event.preventDefault();
    showToast("راهنمای نوبت‌یار به‌زودی اضافه می‌شود.");
  });
}

if ($("#trialInfo")) {
  $("#trialInfo").addEventListener("click", event => {
    event.preventDefault();
    showToast("دوره آزمایشی از اولین اجرای برنامه محاسبه می‌شود.");
  });
}

// اجرای اولیه
renderPersianCalendar();
renderTodayAppointments();
renderAllAppointments();
updateStats();
