// หน้าจอ: DOM และ event (CP5–CP6)
// main.ts ไม่มีกฎของระบบเอง ทุกปุ่มเรียกฟังก์ชันใน borrowRules.ts
// ลำดับทุกครั้ง: event → กฎ → saveItems → render
import type { Equipment } from "../types";
import { loadItems, saveItems } from "../data/store";
import { addItem, borrowItem, listAvailable, removeItem, returnItem } from "../domain/borrowRules";

// ผู้ยืมของแอปนี้
const USER_ID = "ก้อง";

// ---------- หา element ----------
// querySelector อาจได้ null และได้ type กว้าง ๆ เป็น Element
// จึงเช็คด้วย instanceof ก่อนใช้ (ห้ามใช้ ! หรือ as)
const list = document.querySelector("#equipment-list");
const summary = document.querySelector("#summary");
const message = document.querySelector("#message");
if (!(list instanceof HTMLUListElement)) throw new Error("ไม่พบ <ul id=\"equipment-list\">");
if (!(summary instanceof HTMLParagraphElement)) throw new Error("ไม่พบ <p id=\"summary\">");
if (!(message instanceof HTMLParagraphElement)) throw new Error("ไม่พบ <p id=\"message\">");
const form = document.querySelector("#add-form");
const input = document.querySelector("#new-name");
if (!(form instanceof HTMLFormElement)) throw new Error("ไม่พบ <form id=\"add-form\">");
if (!(input instanceof HTMLInputElement)) throw new Error("ไม่พบ <input id=\"new-name\">");

// ---------- state ----------
// ข้อมูลอยู่ที่ตัวแปรนี้ที่เดียว หน้าจอวาดจากตัวแปรนี้
let items: Equipment[] = loadItems();

// ฟังก์ชันที่ใช้ element ข้างบน เขียนเป็น arrow function (const ... = () => {})
// ถ้าเขียน function render() {...} TS จะฟ้อง 'list' is possibly 'null' ทั้งที่เช็คแล้ว
// เพราะ function ถูกยกขึ้นไปไว้บนสุดของไฟล์ ก่อนบรรทัดที่เช็ค

// ---------- แสดงข้อความ ----------
// ส่งข้อความว่าง "" เพื่อซ่อน
const showMessage = (text: string, kind: "error" | "info" = "error"): void => {
  message.textContent = text;
  message.dataset.kind = kind;
  message.hidden = text === "";
};

// ---------- CP5 render ----------
const makeButton = (label: string, action: string, id: number): HTMLButtonElement => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.dataset.action = action;
  button.dataset.id = String(id);
  return button;
};

const render = (current: readonly Equipment[]): void => {
  summary.textContent = `มีอุปกรณ์ ${current.length} รายการ · ว่าง ${listAvailable(current).length}`;

  list.replaceChildren();
  for (const item of current) {
    const li = document.createElement("li");

    const text = document.createElement("span");
    const state = item.status === "available" ? "ว่าง" : `${item.borrowedBy ?? "มีคน"}ยืม`;
    text.textContent = `${item.name} · ${state}`;
    li.append(text);

    if (item.status === "available") {
      li.append(makeButton("ยืม", "borrow", item.id));
    } else {
      li.append(makeButton("คืน", "return", item.id));
    }
    li.append(makeButton("ลบ", "remove", item.id));

    list.append(li);
  }
};

// ---------- CP6 event ----------
// เปลี่ยน state ผ่านกฎ → saveItems → render แล้วซ่อนข้อความเก่า
// ถ้ากฎ throw ให้แสดงข้อความ error แทน (state ไม่เปลี่ยน)
const update = (change: (current: readonly Equipment[]) => Equipment[]): boolean => {
  try {
    items = change(items);
    saveItems(items);
    render(items);
    showMessage("");
    return true;
  } catch (err) {
    showMessage(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    return false;
  }
};

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (update((current) => addItem(current, input.value))) {
    input.value = "";
  }
});

list.addEventListener("click", (event) => {
  const button = event.target;
  if (!(button instanceof HTMLButtonElement)) return;
  const id = Number(button.dataset.id);
  const action = button.dataset.action;
  if (action === "borrow") update((current) => borrowItem(current, id, USER_ID));
  else if (action === "return") update((current) => returnItem(current, id));
  else if (action === "remove") update((current) => removeItem(current, id));
});

render(items);
showMessage(`ยืมในชื่อ ${USER_ID}`, "info");
