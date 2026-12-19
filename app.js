const wilayas = [
"أدرار","الشلف","الأغواط","أم البواقي","باتنة","بجاية","بسكرة","بشار","البليدة","البويرة",
"تمنراست","تبسة","تلمسان","تيارت","تيزي وزو","الجزائر","الجلفة","جيجل","سطيف","سعيدة",
"سكيكدة","سيدي بلعباس","عنابة","قالمة","قسنطينة","المدية","مستغانم","المسيلة","معسكر","ورقلة",
"وهران","البيض","إليزي","برج بوعريريج","بومرداس","الطارف","تندوف","تيسمسيلت","الوادي","خنشلة",
"سوق أهراس","تيبازة","ميلة","عين الدفلى","النعامة","عين تموشنت","غرداية","غليزان",
"تيميمون","برج باجي مختار","أولاد جلال","بني عباس","عين صالح","عين قزام","تقرت","جانت","المغير","المنيعة",
"أفلو","بريكة","القنطرة","بئر العاتر","العريشة","قصر الشلالة","عين وسارة","مسعد","قصر البخاري","بوسعادة","الأبيض سيدي الشيخ"
];

const form = document.getElementById("orderForm");
const button = document.getElementById("submitBtn");
const statusBox = document.getElementById("status");
const wilayaInput = document.getElementById("wilaya");
const wilayaLabel = document.getElementById("wilayaLabel");
const overlay = document.getElementById("wilayaOverlay");
const list = document.getElementById("wilayaList");
const search = document.getElementById("wilayaSearch");

function setStatus(type, message) {
  statusBox.className = "status " + type;
  statusBox.textContent = message;
}

function renderWilayas(query = "") {
  const q = query.trim().toLowerCase();
  list.innerHTML = "";
  wilayas.forEach((name, index) => {
    const number = String(index + 1).padStart(2, "0");
    if (q && !name.toLowerCase().includes(q) && !number.includes(q)) return;
    const item = document.createElement("button");
    item.type = "button";
    item.className = "wilaya-option";
    item.innerHTML = `<small>${number}</small> ${name}`;
    item.addEventListener("click", () => {
      wilayaInput.value = name;
      wilayaLabel.textContent = `${number} — ${name}`;
      overlay.classList.remove("open");
    });
    list.appendChild(item);
  });
  if (!list.children.length) {
    list.textContent = "لم يتم العثور على الولاية.";
  }
}

document.getElementById("wilayaTrigger").addEventListener("click", () => {
  renderWilayas();
  search.value = "";
  overlay.classList.add("open");
  setTimeout(() => search.focus(), 100);
});
document.getElementById("closeWilaya").addEventListener("click", () => overlay.classList.remove("open"));
overlay.addEventListener("click", e => {
  if (e.target === overlay) overlay.classList.remove("open");
});
search.addEventListener("input", () => renderWilayas(search.value));

function normalizePhone(value) {
  let phone = String(value || "").replace(/[^\d+]/g, "");
  if (phone.startsWith("+213")) phone = "0" + phone.slice(4);
  else if (phone.startsWith("213")) phone = "0" + phone.slice(3);
  else if (/^[567]\d{8}$/.test(phone)) phone = "0" + phone;
  return phone;
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  statusBox.className = "status";

  const endpoint = window.VELOR_CONFIG?.SCRIPT_URL || "";
  if (!endpoint.startsWith("https://script.google.com/macros/s/")) {
    setStatus("error", "رابط Google Sheets غير مضبوط في config.js.");
    return;
  }

  const data = new FormData(form);
  const firstName = String(data.get("firstName") || "").trim();
  const lastName = String(data.get("lastName") || "").trim();
  const phone = normalizePhone(data.get("phone"));
  const wilaya = wilayaInput.value;

  if (firstName.length < 2 || lastName.length < 2) {
    setStatus("error", "يرجى إدخال الاسم واللقب بشكل صحيح.");
    return;
  }
  if (!/^0[567]\d{8}$/.test(phone)) {
    setStatus("error", "رقم الهاتف غير صحيح. يجب أن يتكون من 10 أرقام ويبدأ بـ 05 أو 06 أو 07.");
    return;
  }
  if (!wilaya) {
    setStatus("error", "يرجى اختيار ولاية التوصيل.");
    return;
  }

  const randomPart = Array.from(
    crypto.getRandomValues(new Uint8Array(4)),
    n => n.toString(16).padStart(2, "0")
  ).join("").toUpperCase();

  const orderId = "VL-" +
    new Date().toISOString().slice(0, 10).replace(/-/g, "") +
    "-" + randomPart;

  const payload = new URLSearchParams({
    firstName,
    lastName,
    phone,
    wilaya,
    orderId,
    website: ""
  });

  button.disabled = true;
  button.querySelector(".btn-label").textContent = "جارٍ إرسال الطلب...";
  try {
    // Apps Script يستقبل البيانات كـ form parameters.
    await fetch(endpoint, {
      method: "POST",
      mode: "no-cors",
      body: payload
    });

    document.getElementById("confirmOrder").textContent = orderId;
    document.getElementById("confirmName").textContent = firstName + " " + lastName;
    document.getElementById("confirmPhone").textContent = phone;
    document.getElementById("confirmWilaya").textContent = wilaya;
    document.getElementById("confirmOverlay").classList.add("open");

    form.reset();
    wilayaInput.value = "";
    wilayaLabel.textContent = "اختر ولاية التوصيل";
  } catch (error) {
    setStatus("error", "تعذر إرسال الطلب. تحقق من اتصال الإنترنت وحاول مرة أخرى.");
  } finally {
    button.disabled = false;
    button.querySelector(".btn-label").textContent = "تأكيد وإرسال الطلب";
  }
});

document.getElementById("closeConfirm").addEventListener("click", () => {
  document.getElementById("confirmOverlay").classList.remove("open");
});
document.getElementById("confirmOverlay").addEventListener("click", e => {
  if (e.target.id === "confirmOverlay") e.currentTarget.classList.remove("open");
});

console.log("VELOR: " + wilayas.length + " wilayas loaded.");


document.getElementById("copyOrder").addEventListener("click", async () => {
  const orderId = document.getElementById("confirmOrder").textContent;
  const copyButton = document.getElementById("copyOrder");
  try {
    await navigator.clipboard.writeText(orderId);
    copyButton.textContent = "تم نسخ رقم الطلب ✓";
  } catch {
    copyButton.textContent = "تعذر النسخ";
  }
});
