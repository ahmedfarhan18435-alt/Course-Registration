const page = document.body.className.replace("page-", "");

const getData = (key, defaultVal) => JSON.parse(localStorage.getItem(key)) || defaultVal;

let users = getData("users", [
  { name: "Sara Ahmed", email: "student@uni.edu", password: "1234", role: "student" },
  { name: "Administrator", email: "admin@uni.edu", password: "1234", role: "admin" }
]);

let courses = getData("courses", [
  { id: 1, code: "CS101", name: "Programming Fundamentals", dept: "Computer Science", hours: 3, day: "Sun", start: 9, capacity: 30, enrolled: 28 },
  { id: 2, code: "CS210", name: "Data Structures", dept: "Computer Science", hours: 3, day: "Mon", start: 10, capacity: 25, enrolled: 10 },
  { id: 3, code: "IS220", name: "Database Systems", dept: "Information Systems", hours: 3, day: "Tue", start: 11, capacity: 30, enrolled: 30 },
  { id: 4, code: "IS301", name: "Systems Analysis and Design", dept: "Information Systems", hours: 3, day: "Sun", start: 12, capacity: 35, enrolled: 20 },
  { id: 5, code: "BUS110", name: "Principles of Management", dept: "Business", hours: 2, day: "Wed", start: 13, capacity: 40, enrolled: 15 }
]);

let regs = getData("regs", []);
let user = getData("user", null);

if (!user) {
  if (!["login", "signup"].includes(page)) location.href = "login.html";
} else if (user.role === "admin" && ["dashboard", "schedule"].includes(page)) {
  location.href = "admin.html";
} else if (user.role !== "admin" && page === "admin") {
  location.href = "index.html";
}

const showMsg = (text, type = "error") => {
  const msgBox = document.getElementById("message");
  if (msgBox) {
    msgBox.textContent = text;
    msgBox.className = `message ${type}`;
  }
};

document.querySelectorAll("nav a").forEach(link => {
  const role = link.dataset.role;
  if (role && user?.role !== role) link.style.display = "none";
  if (link.id === "logout") link.onclick = () => localStorage.removeItem("user");
});

const savedMsg = JSON.parse(sessionStorage.getItem("flash"));
if (savedMsg) {
  showMsg(savedMsg.t, savedMsg.type);
  sessionStorage.removeItem("flash");
}

//صفحة تسجيل الدخول
if (page === "login") {
  document.getElementById("loginForm").onsubmit = (e) => {
    e.preventDefault();
    const email = document.getElementById("email").value.trim().toLowerCase();
    const password = document.getElementById("password").value;
    const foundUser = users.find(u => u.email === email && u.password === password);
    if (!foundUser) return showMsg("Wrong email or password.");
    localStorage.setItem("user", JSON.stringify(foundUser));
    location.href = foundUser.role === "admin" ? "admin.html" : "index.html";
  };
}
//صفحة إنشاء حساب جديد
if (page === "signup") {
  document.getElementById("signupForm").onsubmit = (e) => {
    e.preventDefault();
    const email = document.getElementById("email").value.trim().toLowerCase();
    if (users.some(u => u.email === email)) {
      return showMsg("This email is already registered.");
    }
    users.push({
      name: document.getElementById("fullName").value.trim(),
      email,
      password: document.getElementById("password").value,
      major: document.getElementById("major")?.value || "",
      role: "student"
    });
    localStorage.setItem("users", JSON.stringify(users));
    sessionStorage.setItem("flash", JSON.stringify({
      t: "Account created. You can log in now.",
      type: "success"
    }));
    location.href = "login.html";
  };
}

const getMyCourses = () => {
  const myIds = regs.filter(r => r.email === user.email).map(r => r.id);
  return courses.filter(c => myIds.includes(c.id));
};

//صفحة لوحة التحكم (Dashboard)
if (page === "dashboard") {
  document.getElementById("welcome").textContent = `Welcome, ${user.name}`;
  const myCourses = getMyCourses();
  document.getElementById("courseCount").textContent = myCourses.length;
  document.getElementById("creditHours").textContent = myCourses.reduce((sum, c) => sum + c.hours, 0);
  document.querySelector("#dashTable tbody").innerHTML = myCourses.length
    ? myCourses.map(c => `
        <tr>
          <td>${c.code}</td>
          <td>${c.name}</td>
          <td>${c.hours}</td>
          <td>${c.day} ${c.start}:00</td>
        </tr>`).join("")
    : `<tr><td colspan="4">You have not registered for any course yet.</td></tr>`;
}

//صفحة استعراض المواد (Courses)
if (page === "courses") {
  const show = () => {
    const q = document.getElementById("search").value.trim().toLowerCase();
    const d = document.getElementById("department").value;
    const filtered = courses.filter(c => 
      `${c.code} ${c.name}`.toLowerCase().includes(q) && (!d || c.dept === d)
    );
    document.querySelector("#coursesTable tbody").innerHTML = filtered.length
      ? filtered.map(c => {
          const left = c.capacity - c.enrolled;
          return `
            <tr>
              <td>${c.code}</td>
              <td>${c.name}</td>
              <td>${c.hours}</td>
              <td>${c.day} ${c.start}:00</td>
              <td>${left > 0 ? left : `<span class="full">Full</span>`}</td>
              <td><a class="btn small secondary" href="course-details.html?id=${c.id}">Details</a></td>
            </tr>`;
        }).join("")
      : `<tr><td colspan="6">No courses match your search.</td></tr>`;
  };
  show();
  document.getElementById("search").oninput = show;
  document.getElementById("department").onchange = show;
  document.getElementById("searchForm").onsubmit = (e) => { e.preventDefault(); show(); };
}

//صفحة تفاصيل المادة والتسجيل (Course Details)
if (page === "details") {
  const id = new URLSearchParams(location.search).get("id");
  const c = courses.find(course => course.id == id);

  if (!c) {
    location.href = "courses.html";
  } else {
    document.getElementById("courseTitle").textContent = `${c.code} - ${c.name}`;
    document.getElementById("courseDepartment").textContent = c.dept;
    document.getElementById("courseHours").textContent = c.hours;
    document.getElementById("courseTime").textContent = `${c.day} ${c.start}:00`;
    document.getElementById("courseSeats").textContent = `${c.enrolled} of ${c.capacity} taken`;
    const regBtn = document.getElementById("registerBtn");
    if (user.role === "admin") regBtn.style.display = "none";
    regBtn.onclick = () => {
      if (c.enrolled >= c.capacity) return showMsg("This course is full.");
      const myCourses = getMyCourses();
      if (myCourses.some(mc => mc.id === c.id)) {
        return showMsg("You are already registered for this course.");
      }
      const conflict = myCourses.find(mc => mc.day === c.day && mc.start === c.start);
      if (conflict) {
        return showMsg(`Time conflict with ${conflict.code}.`);
      }
      c.enrolled++;
      regs.push({ email: user.email, id: c.id });
      localStorage.setItem("courses", JSON.stringify(courses));
      localStorage.setItem("regs", JSON.stringify(regs));
      sessionStorage.setItem("flash", JSON.stringify({
        t: `You are registered for ${c.code}.`,
        type: "success"
      }));
      location.href = "schedule.html";
    };
  }
}

//صفحة الجدول الدراسي (Schedule)
if (page === "schedule") {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu"];
  const show = () => {
    const myList = getMyCourses();
    const total = myList.reduce((sum, c) => sum + c.hours, 0);
    let weekHtml = "";
    for (let h = 8; h <= 16; h++) {
      const cells = days.map(day => {
        const c = myList.find(item => item.day === day && item.start === h);
        return c ? `<td class="busy">${c.code}</td>` : `<td></td>`;
      }).join("");
      weekHtml += `<tr><td>${h > 12 ? h - 12 : h}:00</td>${cells}</tr>`;
    }
    document.querySelector("#weeklyTable tbody").innerHTML = weekHtml;
    document.querySelector("#registeredTable tbody").innerHTML = myList.length
      ? myList.map(c => `
          <tr>
            <td>${c.code}</td><td>${c.name}</td><td>${c.hours}</td><td>Confirmed</td>
            <td><button class="drop-btn" data-id="${c.id}">Drop</button></td>
          </tr>`).join("") +
        `<tr>
          <td colspan="2"><b>Total credit hours</b></td><td colspan="3"><b>${total}</b></td>
        </tr>`
      : `<tr>
        <td colspan="5">No courses yet. Register from the course list.</td>
      </tr>`;
  };

  show();
  document.getElementById("printBtn").onclick = () => window.print();
  document.getElementById("registeredTable").onclick = (e) => {
    if (!e.target.classList.contains("drop-btn")) return;
    const id = e.target.dataset.id;
    const course = courses.find(c => c.id == id);
    if (course) course.enrolled--;
    regs = regs.filter(r => !(r.email === user.email && r.id == id));
    localStorage.setItem("courses", JSON.stringify(courses));
    localStorage.setItem("regs", JSON.stringify(regs));
    show();
    showMsg("Course dropped.", "success");
  };
}
// صفحة إدارة المواد (Admin)
if (page === "admin") {
  let editingId = null;
  const form = document.getElementById("courseForm");
  const show = () => {
    document.querySelector("#adminTable tbody").innerHTML = courses.length
      ? courses.map(c => `
          <tr>
            <td>${c.code}</td>
            <td>${c.name}</td>
            <td>${c.dept}</td>
            <td>${c.day} ${c.start}:00</td>
            <td>${c.enrolled} / ${c.capacity}</td>
            <td>
              <button class="edit-btn" data-id="${c.id}">Edit</button>
              <button class="delete-btn" data-id="${c.id}">Delete</button>
            </td>
          </tr>`).join("")
      : `<tr>
          <td colspan="6">No courses yet. Add one using the form above.</td>
      </tr>`;
  };
  show();
  form.onreset = () => {
    editingId = null;
    document.getElementById("formTitle").textContent = "Add course";
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    const data = {
      code: document.getElementById("code").value.trim(),
      name: document.getElementById("name").value.trim(),
      dept: document.getElementById("dept").value,
      hours: Number(document.getElementById("hours").value),
      day: document.getElementById("day").value,
      start: Number(document.getElementById("startHour").value),
      capacity: Number(document.getElementById("capacity").value)
    };
    if (courses.some(c => c.code.toLowerCase() === data.code.toLowerCase() && c.id != editingId)) {
      return showMsg("A course with this code already exists.");
    }
    if (editingId) {
      const course = courses.find(c => c.id == editingId);
      if (data.capacity < course.enrolled) {
        return showMsg("Capacity cannot be less than enrolled students.");
      }
      Object.assign(course, data);
      showMsg("Course updated.", "success");
    } else {
      courses.push({ id: Date.now(), enrolled: 0, ...data });
      showMsg("Course added.", "success");
    }
    localStorage.setItem("courses", JSON.stringify(courses));
    show();
    form.reset();
  };
  document.getElementById("adminTable").onclick = (e) => {
    const id = e.target.dataset.id;
    if (!id) return;
    if (e.target.classList.contains("edit-btn")) {
      const c = courses.find(course => course.id == id);
      if (!c) return;
      editingId = c.id;
      document.getElementById("formTitle").textContent = `Edit course ${c.code}`;
      document.getElementById("code").value = c.code;
      document.getElementById("name").value = c.name;
      document.getElementById("dept").value = c.dept;
      document.getElementById("hours").value = c.hours;
      document.getElementById("day").value = c.day;
      document.getElementById("startHour").value = c.start;
      document.getElementById("capacity").value = c.capacity;
      window.scrollTo(0, 0);
    }
    if (e.target.classList.contains("delete-btn")) {
      if (!confirm("Delete this course?")) return;
      courses = courses.filter(c => c.id != id);
      regs = regs.filter(r => r.id != id);
      localStorage.setItem("courses", JSON.stringify(courses));
      localStorage.setItem("regs", JSON.stringify(regs));
      show();
      showMsg("Course deleted.", "success");
    }
  };
}