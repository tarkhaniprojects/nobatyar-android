
"use strict";

const $ = selector => document.querySelector(selector);

const STORAGE_KEY = "nobatyar_data_v1";
const TRIAL_KEY = "nobatyar_trial_started_v1";

let appointments = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

function toPersian(value) {
  return String(value).replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[d]);
}

function todayPersian() {
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date());
}

function getPersianDate() {
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
  }).format(new Date());
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appointments));
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(showToast.timer);

  showToast.timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}

// تاریخ امروز
$("#todayDate").textContent = getPersianDate();
$("#todayChip").textContent = getPersianDate();

// دوره آزمایشی ۷ روزه
let trialStarted = Number(localStorage.getItem(TRIAL_KEY));

if (!trialStarted) {
  trialStarted = Date.now();
  localStorage.setItem(TRIAL_KEY, String(trialStarted));
}

function updateTrial() {
  const duration = 7 * 24 * 60 * 60 * 1000;
  const remaining = Math.max(0, duration - (Date.now() - trialStarted));
  const days = Math.ceil(remaining / (24 * 60 * 60 * 1000));

  $("#trialDays").textContent = toPersian(days);

  if (remaining <= 0) {
    $("#trialText").textContent = "دوره آزمایشی به پایان رسیده است.";
    $("#trialBanner").classList.add("trial-ended");
    $("#trialInfo").textContent = "فعال‌سازی نسخه پولی";
  }
}

updateTrial();

// منوی صفحات
const pageNames = {
  dashboard: "داشبورد",
  appointments: "نوبت‌ها",
  customers: "مشتریان",
  services: "خدمات",
  schedule: "ساعات کاری",
  reports: "گزارش‌ها",
  settings: "تنظیمات"
};


function showPage(page) {
  const dashboard = $("#dashboardPage");
  const appointmentsPage = $("#appointmentsPage");
  const placeholder = $("#placeholderPage");

  dashboard.classList.toggle("hidden", page !== "dashboard");
  appointmentsPage.classList.toggle("hidden", page !== "appointments");

  const isPlaceholder = page !== "dashboard" && page !== "appointments";
  placeholder.classList.toggle("hidden", !isPlaceholder);

  $("#pageTitle").textContent = pageNames[page] || "داشبورد";

  if (isPlaceholder) {
    $("#placeholderTitle").textContent =
      `بخش ${pageNames[page] || ""} در حال آماده‌سازی است`;
  }

  document.querySelectorAll(".nav-link").forEach(link => {
    link.classList.toggle("active", link.dataset.page === page);
  });

  $("#sidebar").classList.remove("open");
}


document.querySelectorAll(".nav-link").forEach(link => {
  link.addEventListener("click", event => {
    event.preventDefault();
    showPage(link.dataset.page);
  });
});

document.querySelectorAll("[data-page-link]").forEach(link => {
  link.addEventListener("click", event => {
    event.preventDefault();
    showPage(link.dataset.pageLink);
  });
});

$("#backDashboard").addEventListener("click", () => {
  showPage("dashboard");
});

$("#menuToggle").addEventListener("click", () => {
  $("#sidebar").classList.toggle("open");
});

// پنجره ثبت نوبت
const modal = $("#appointmentModal");

function openModal() {
  modal.classList.remove("hidden");
}

function closeModal() {
  modal.classList.add("hidden");
}

$("#newAppointmentBtn").addEventListener("click", openModal);
$("#quickNew").addEventListener("click", openModal);
$("#closeModal").addEventListener("click", closeModal);
$("#cancelModal").addEventListener("click", closeModal);

modal.addEventListener("click", event => {
  if (event.target === modal) closeModal();
});

// ثبت نوبت
$("#appointmentForm").addEventListener("submit", event => {
  event.preventDefault();

  const form = new FormData(event.currentTarget);

  const appointment = {
    id: Date.now(),
    customer: String(form.get("customer")).trim(),
    date: String(form.get("date")).trim(),
    time: String(form.get("time")),
    service: String(form.get("service")).trim(),
    price: Number(form.get("price") || 0),
    status: "waiting"
  };

  if (
    !appointment.customer ||
    !appointment.date ||
    !appointment.time ||
    !appointment.service
  ) {
    showToast("لطفاً اطلاعات ضروری را کامل کنید.");
    return;
  }

  appointments.push(appointment);

  saveData();
  renderAppointments();
  updateStats();

  event.currentTarget.reset();
  closeModal();

  showToast("نوبت با موفقیت ثبت شد.");
});

// نمایش نوبت‌ها
function renderAppointments() {
  const list = $("#appointmentList");

  const today = todayPersian();

  const todayItems = appointments.filter(item => {
    return item.date === today;
  });

  if (todayItems.length === 0) {
    list.innerHTML = '<div class="empty-state">برای امروز نوبتی ثبت نشده است.</div>';
    return;
  }

  list.innerHTML = todayItems
    .sort((a, b) => a.time.localeCompare(b.time))
    .map(item => `
      <div class="appointment-row">
        <div class="time">${toPersian(item.time)}</div>
        <div class="timeline-dot green-dot"></div>
        <div class="customer-avatar green-bg">
          ${escapeHTML(item.customer.charAt(0))}
        </div>
        <div class="customer-info">
          <strong>${escapeHTML(item.customer)}</strong>
          <span>${escapeHTML(item.service)}</span>
        </div>
        <div class="appointment-meta">
          <strong>${toPersian(item.price.toLocaleString("en-US"))}</strong>
          <span class="status waiting">در انتظار</span>
        </div>
      </div>
    `).join("");
}

// جلوگیری از ورود HTML ناخواسته
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// محاسبه آمار

function updateStats() {
  const today = todayPersian();

  const todayItems = appointments.filter(
    item => item.date === today
  );

  const pending = appointments.filter(
    item => item.status === "waiting"
  );

  const income = todayItems
    .filter(item => item.status === "done")
    .reduce((sum, item) => sum + item.price, 0);

  const customers = new Set(
    appointments.map(item => item.customer.trim())
  );

  const setText = (selector, value) => {
    const element = $(selector);
    if (element) element.textContent = toPersian(value);
  };

  setText("#todayAppointments", todayItems.length);
  setText("#pendingAppointments", pending.length);
  setText("#totalCustomers", customers.size);
  setText("#todayIncome", income.toLocaleString("en-US"));
}


// راهنما و دوره آزمایشی
$("#helpLink").addEventListener("click", event => {
  event.preventDefault();
  showToast("راهنمای نوبت‌یار به‌زودی اضافه می‌شود.");
});

$("#trialInfo").addEventListener("click", event => {
  event.preventDefault();
  showToast("دوره آزمایشی از اولین اجرای برنامه محاسبه می‌شود.");
});

// اجرای اولیه
renderAppointments();
updateStats();


// =====================================
// تقویم شمسی ایرانی
// =====================================

const calendar = $("#persianCalendar");
const dateInput = $("#date");
const calendarTitle = $("#calendarTitle");
const calendarDays = $("#calendarDays");

let calendarCursor = new Date();
let selectedPersianDate = "";

const persianFormatter = new Intl.DateTimeFormat(
  "en-US-u-ca-persian",
  {
    year: "numeric",
    month: "numeric",
    day: "numeric"
  }
);

const persianMonthFormatter = new Intl.DateTimeFormat(
  "fa-IR-u-ca-persian",
  {
    year: "numeric",
    month: "long"
  }
);

function getJalaliParts(date) {
  const parts = persianFormatter.formatToParts(date);

  return {
    year: Number(parts.find(p => p.type === "year").value),
    month: Number(parts.find(p => p.type === "month").value),
    day: Number(parts.find(p => p.type === "day").value)
  };
}

function getMonthDates(anchor) {
  let firstDay = null;
  const target = getJalaliParts(anchor);

  for (let offset = -35; offset <= 5; offset++) {
    const candidate = new Date(anchor);
    candidate.setDate(candidate.getDate() + offset);

    const parts = getJalaliParts(candidate);

    if (
      parts.year === target.year &&
      parts.month === target.month &&
      parts.day === 1
    ) {
      firstDay = candidate;
      break;
    }
  }

  if (!firstDay) return [];

  const dates = [];

  for (let i = 0; i < 32; i++) {
    const date = new Date(firstDay);
    date.setDate(firstDay.getDate() + i);

    const parts = getJalaliParts(date);

    if (
      parts.year !== target.year ||
      parts.month !== target.month
    ) {
      break;
    }

    dates.push({
      date,
      day: parts.day
    });
  }

  return dates;
}

function formatJalaliDate(date) {
  const parts = getJalaliParts(date);

  return toPersian(
    `${parts.year}/${String(parts.month).padStart(2, "0")}/${String(parts.day).padStart(2, "0")}`
  );
}

function renderPersianCalendar() {
  const dates = getMonthDates(calendarCursor);

  calendarTitle.textContent =
    persianMonthFormatter.format(calendarCursor);

  calendarDays.replaceChildren();

  if (!dates.length) return;

  const firstWeekday = (dates[0].date.getDay() + 1) % 7;

  for (let i = 0; i < firstWeekday; i++) {
    const empty = document.createElement("span");
    calendarDays.appendChild(empty);
  }

  const today = new Date();
  const todayParts = getJalaliParts(today);

  dates.forEach(item => {
    const button = document.createElement("button");
    const parts = getJalaliParts(item.date);

    button.type = "button";
    button.textContent = toPersian(item.day);

    const isToday =
      parts.year === todayParts.year &&
      parts.month === todayParts.month &&
      parts.day === todayParts.day;

    if (isToday) {
      button.classList.add("today");
    }

    if (formatJalaliDate(item.date) === selectedPersianDate) {
      button.classList.add("selected");
    }

    button.addEventListener("click", () => {
      selectedPersianDate = formatJalaliDate(item.date);
      dateInput.value = selectedPersianDate;

      calendar.classList.add("hidden");
    });

    calendarDays.appendChild(button);
  });
}

// باز کردن تقویم
dateInput.addEventListener("click", () => {
  calendarCursor = new Date();
  calendar.classList.remove("hidden");
  renderPersianCalendar();
});

// ماه قبل
$("#prevMonth").addEventListener("click", () => {
  calendarCursor.setDate(calendarCursor.getDate() - 35);
  renderPersianCalendar();
});

// ماه بعد
$("#nextMonth").addEventListener("click", () => {
  calendarCursor.setDate(calendarCursor.getDate() + 35);
  renderPersianCalendar();
});

// بستن تقویم هنگام انتخاب تاریخ یا بستن فرم
$("#appointmentForm").addEventListener("reset", () => {
  calendar.classList.add("hidden");
  selectedPersianDate = "";
});

// مقدار اولیه تاریخ
dateInput.setAttribute("placeholder", "برای انتخاب تاریخ کلیک کنید");


// انتخاب ساعت و دقیقه به فرمت ۲۴ ساعته

const hourSelect = document.querySelector("#hourSelect");
const minuteSelect = document.querySelector("#minuteSelect");
const timeInput = document.querySelector("#time");

// ساعت‌ها از 00 تا 23 با اعداد انگلیسی
for (let hour = 0; hour < 24; hour++) {
  const value = String(hour).padStart(2, "0");
  const option = document.createElement("option");

  option.value = value;
  option.textContent = value;
  hourSelect.appendChild(option);
}

// دقیقه‌ها با فاصله 15 دقیقه
[0, 15, 30, 45].forEach(minute => {
  const value = String(minute).padStart(2, "0");
  const option = document.createElement("option");

  option.value = value;
  option.textContent = value;
  minuteSelect.appendChild(option);
});

// ثبت ساعت انتخاب‌شده
function updateSelectedTime() {
  if (hourSelect.value !== "" && minuteSelect.value !== "") {
    timeInput.value = `${hourSelect.value}:${minuteSelect.value}`;
  } else {
    timeInput.value = "";
  }
}

hourSelect.addEventListener("change", updateSelectedTime);
minuteSelect.addEventListener("change", updateSelectedTime);

$("#appointmentForm").addEventListener("reset", () => {
  hourSelect.value = "";
  minuteSelect.value = "";
  timeInput.value = "";
});
