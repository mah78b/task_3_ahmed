"use strict";

class Student {
  #name;
  #subjectOne;
  #subjectTwo;
  #subjectThree;
  #attendance;

  constructor(name, subjectOne, subjectTwo, subjectThree, attendance) {
    this.name = name;
    this.subjectOne = subjectOne;
    this.subjectTwo = subjectTwo;
    this.subjectThree = subjectThree;
    this.attendance = attendance;
  }

  get name() {
    return this.#name;
  }

  set name(value) {
    const cleanName = String(value).trim();

    if (!cleanName) {
      throw new Error("اكتب اسم الطالب من فضلك.");
    }

    this.#name = cleanName;
  }

  get subjectOne() {
    return this.#subjectOne;
  }

  set subjectOne(value) {
    this.#subjectOne = this.#validateScore(value, "المادة الأولى");
  }

  get subjectTwo() {
    return this.#subjectTwo;
  }

  set subjectTwo(value) {
    this.#subjectTwo = this.#validateScore(value, "المادة الثانية");
  }

  get subjectThree() {
    return this.#subjectThree;
  }

  set subjectThree(value) {
    this.#subjectThree = this.#validateScore(value, "المادة الثالثة");
  }

  get attendance() {
    return this.#attendance;
  }

  set attendance(value) {
    this.#attendance = this.#validateScore(value, "نسبة الحضور");
  }

  #validateScore(value, label) {
    if (value === "" || value === null || value === undefined) {
      throw new Error(`حقل ${label} مطلوب.`);
    }

    const score = Number(value);

    if (!Number.isFinite(score) || score < 0 || score > 100) {
      throw new Error(`${label}: لازم تدخل رقم من ٠ إلى ١٠٠.`);
    }

    return score;
  }

  get average() {
    return (this.#subjectOne + this.#subjectTwo + this.#subjectThree) / 3;
  }
}

const studentsList = [];
const STORAGE_KEY = "sijil-students";

const studentForm = document.getElementById("studentForm");
const studentNameInput = document.getElementById("studentName");
const subjectOneInput = document.getElementById("subjectOne");
const subjectTwoInput = document.getElementById("subjectTwo");
const subjectThreeInput = document.getElementById("subjectThree");
const attendanceInput = document.getElementById("attendance");

const errorBox = document.getElementById("errorBox");
const studentsListBox = document.getElementById("studentsList");
const emptyState = document.getElementById("emptyState");
const reportBox = document.getElementById("reportBox");
const committeeButton = document.getElementById("committeeButton");
const studentCount = document.getElementById("studentCount");
const graceCount = document.getElementById("graceCount");

const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");

const deleteModal = document.getElementById("confirmDeleteModal");
const deleteDialogMessage = document.getElementById("deleteDialogMessage");
const cancelDeleteButton = document.getElementById("cancelDeleteButton");
const confirmDeleteButton = document.getElementById("confirmDeleteButton");
const toastMessage = document.getElementById("toastMessage");
const toastText = document.getElementById("toastText");

const arabicNumber = new Intl.NumberFormat("ar-EG", {
  maximumFractionDigits: 2
});

let pendingDelete = null;
let toastTimeout;

function formatNumber(value) {
  return arabicNumber.format(value);
}

function updateCounts() {
  studentCount.textContent = formatNumber(studentsList.length);

  const eligibleStudents = studentsList.filter(
    (student) => student.average >= 40 && student.average < 50
  );

  graceCount.textContent = formatNumber(eligibleStudents.length);
}

function saveStudents() {
  try {
    const data = studentsList.map((student) => ({
      name: student.name,
      subjectOne: student.subjectOne,
      subjectTwo: student.subjectTwo,
      subjectThree: student.subjectThree,
      attendance: student.attendance
    }));

    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // يظل التطبيق يعمل لو تخزين المتصفح غير متاح.
  }
}

function renderStudent(student) {
  emptyState.hidden = true;

  const row = document.createElement("article");
  row.className = "student-row";

  const avatar = document.createElement("span");
  avatar.className = "student-avatar";
  avatar.textContent = student.name.charAt(0);

  const meta = document.createElement("div");
  meta.className = "student-meta";

  const name = document.createElement("strong");
  name.textContent = student.name;

  const attendance = document.createElement("span");
  attendance.textContent = `الحضور ${formatNumber(student.attendance)}٪`;
  meta.append(name, attendance);

  const average = document.createElement("span");
  average.className = "average-pill";
  average.textContent = `المتوسط ${formatNumber(student.average)}`;

  const deleteButton = document.createElement("button");
  deleteButton.className = "delete-student-button";
  deleteButton.type = "button";
  deleteButton.textContent = "🗑️";
  deleteButton.title = "حذف الطالب";
  deleteButton.setAttribute("aria-label", `حذف الطالب ${student.name}`);
  deleteButton.addEventListener("click", () => {
    openDeleteDialog(student, row, deleteButton);
  });

  row.append(avatar, meta, average, deleteButton);
  studentsListBox.append(row);
}

function loadStudents() {
  try {
    const savedData = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(savedData)) return;

    savedData.forEach((item) => {
      try {
        const student = new Student(
          item.name,
          item.subjectOne,
          item.subjectTwo,
          item.subjectThree,
          item.attendance
        );

        studentsList.push(student);
        renderStudent(student);
      } catch {
        // يتجاوز أي سجل محفوظ غير صالح.
      }
    });

    updateCounts();
  } catch {
    // يبدأ بسجل فارغ لو البيانات المحفوظة غير متاحة.
  }
}

function openDeleteDialog(student, row, trigger) {
  pendingDelete = { student, row, trigger };
  deleteDialogMessage.textContent = `هيتم حذف ${student.name} من السجل. متأكد؟`;
  deleteModal.hidden = false;
  document.body.classList.add("dialog-open");
  cancelDeleteButton.focus();
}

function closeDeleteDialog() {
  deleteModal.hidden = true;
  document.body.classList.remove("dialog-open");

  if (pendingDelete?.trigger?.isConnected) {
    pendingDelete.trigger.focus();
  }

  pendingDelete = null;
}

function showToast(message) {
  toastText.textContent = message;
  toastMessage.hidden = false;

  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => {
    toastMessage.hidden = true;
  }, 2800);
}

cancelDeleteButton.addEventListener("click", closeDeleteDialog);

deleteModal.addEventListener("click", (event) => {
  if (event.target === deleteModal) {
    closeDeleteDialog();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !deleteModal.hidden) {
    closeDeleteDialog();
  }
});

confirmDeleteButton.addEventListener("click", () => {
  if (!pendingDelete) return;

  const { student, row } = pendingDelete;
  const index = studentsList.indexOf(student);

  if (index === -1) {
    closeDeleteDialog();
    return;
  }

  studentsList.splice(index, 1);
  row.remove();
  saveStudents();
  updateCounts();

  if (studentsList.length === 0) {
    emptyState.hidden = false;
  }

  reportBox.hidden = true;
  closeDeleteDialog();
  showToast(`تم حذف ${student.name} من السجل.`);
});

studentForm.addEventListener("submit", (event) => {
  event.preventDefault();
  errorBox.hidden = true;
  errorBox.textContent = "";

  try {
    const student = new Student(
      studentNameInput.value,
      subjectOneInput.value,
      subjectTwoInput.value,
      subjectThreeInput.value,
      attendanceInput.value
    );

    studentsList.push(student);
    saveStudents();
    renderStudent(student);
    updateCounts();
    studentForm.reset();
    reportBox.hidden = true;
  } catch (error) {
    errorBox.textContent = error.message;
    errorBox.hidden = false;
  }
});

committeeButton.addEventListener("click", () => {
  const studentsForGrace = studentsList.filter(
    (student) => student.average >= 40 && student.average < 50
  );

  const adjustedStudents = studentsForGrace.map((student) => ({
    name: student.name,
    adjustedAverage: student.average + 5
  }));

  const adjustedTotal = adjustedStudents.reduce(
    (total, student) => total + student.adjustedAverage,
    0
  );

  const overallAverage = adjustedStudents.length
    ? adjustedTotal / adjustedStudents.length
    : 0;

  reportBox.replaceChildren();
  reportBox.hidden = false;

  const title = document.createElement("div");
  title.className = "report-title";
  title.innerHTML =
    `<span>تقرير لجنة الرأفة</span>` +
    `<span class="report-number">${formatNumber(adjustedStudents.length)} طالب</span>`;
  reportBox.append(title);

  if (adjustedStudents.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "report-empty";
    emptyMessage.textContent = studentsList.length
      ? "لا يوجد طالب متوسطه بين ٤٠ وأقل من ٥٠."
      : "أضف طلابًا إلى السجل أولًا لعرض التقرير.";

    reportBox.append(emptyMessage);
    return;
  }

  const list = document.createElement("div");
  list.className = "report-list";

  adjustedStudents.forEach((student) => {
    const row = document.createElement("div");
    row.className = "report-row";

    const name = document.createElement("span");
    name.textContent = student.name;

    const score = document.createElement("strong");
    score.textContent = `${formatNumber(student.adjustedAverage)}٪`;

    row.append(name, score);
    list.append(row);
  });

  reportBox.append(list);

  const summary = document.createElement("div");
  summary.className = "report-average";
  summary.innerHTML =
    `<span>المتوسط العام بعد الرأفة</span>` +
    `<strong>${formatNumber(overallAverage)}٪</strong>`;

  reportBox.append(summary);
});

themeToggle.addEventListener("click", () => {
  const isDark = document.body.classList.toggle("dark");
  themeIcon.textContent = isDark ? "☀" : "☾";
  themeToggle.querySelector(".theme-label").textContent =
    isDark ? "الوضع الفاتح" : "الوضع الداكن";

  try {
    localStorage.setItem("sijil-theme", isDark ? "dark" : "light");
  } catch {
    // يظل تبديل الوضع يعمل لو التخزين غير متاح.
  }
});

try {
  if (localStorage.getItem("sijil-theme") === "dark") {
    document.body.classList.add("dark");
    themeIcon.textContent = "☀";
    themeToggle.querySelector(".theme-label").textContent = "الوضع الفاتح";
  }
} catch {
  // يستخدم الوضع الفاتح عند تعذر قراءة التخزين.
}

loadStudents();

if (
  "serviceWorker" in navigator &&
  (location.protocol === "https:" || location.hostname === "localhost")
) {
  navigator.serviceWorker.register("./sw.js").catch(() => {
    // تظل الصفحة تعمل أونلاين لو فشل تسجيل خدمة الأوفلاين.
  });
}