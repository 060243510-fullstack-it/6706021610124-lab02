// หน้าจอ: DOM และ event (CP5–CP6)
// main.ts ไม่มีกฎของระบบเอง ทุกปุ่มเรียกฟังก์ชันใน borrowRules.ts
// ลำดับทุกครั้ง: event → กฎ → saveItems → render
import type { Equipment } from "../types";
import { loadItems } from "../data/store";
// CP5–CP6: import ฟังก์ชันที่ต้องใช้เพิ่ม เช่น
// import { listAvailable, borrowItem } from "../domain/borrowRules";
// import { saveItems } from "../data/store";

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
// CP6: หา #add-form (HTMLFormElement) และ #new-name (HTMLInputElement) แบบเดียวกัน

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
const render = (current: readonly Equipment[]): void => {
  summary.textContent = `มีอุปกรณ์ ${current.length} รายการ`;

  // CP5: วาดรายการอุปกรณ์ใน list (ต่อยอดจาก Lab 1 CP5 ที่ใช้ for...of + createElement("li"))
  // 1. list.replaceChildren() ล้างของเก่าก่อน
  // 2. ทุกชิ้นสร้าง <li> ที่มี
  //    - <span> ข้อความ "กล้อง · ว่าง" หรือ "โปรเจกเตอร์ · อาจารย์ยืม"
  //    - ปุ่ม "ยืม" (dataset.action = "borrow") ถ้าว่าง หรือ "คืน" (dataset.action = "return") ถ้าถูกยืม
  //    - ปุ่ม "ลบ" (dataset.action = "remove")
  //    - ทุกปุ่มใส่ dataset.id = String(item.id)
  // 3. ใช้ textContent เท่านั้น ห้ามใช้ innerHTML กับชื่ออุปกรณ์ (XSS)
  // 4. summary บอกจำนวนที่ว่างด้วย เช่น "มีอุปกรณ์ 4 รายการ · ว่าง 2" (ใช้ listAvailable)
  list.replaceChildren()
  let listItem = items.map((item) => {
    let li = document.createElement('li')
    li.style.display = "flex"
    li.textContent = item.name  

   

    let container = document.createElement('div')
    container.className = "container"
    container.style.display = "flex"
    container.style.width = "100%"
    container.style.marginBottom = "10px"

    let span = document.createElement("li")
    span.textContent = item.status === "available" ? "ว่าง" : item.borrowedBy ?? "ไม่ระบุ"
    span.style.display = "flex"
    span.style.justifyContent = "center"
    span.style.alignItems = "center"
    span.style.marginLeft = "20px"
    span.style.marginRight = "20px"

    let btn_group = document.createElement('div')
    btn_group.className = "btn-group"
    btn_group.style.display = "flex"
    btn_group.style.gap = "10px"
    btn_group.style.marginLeft = "auto"
    // btn borrow
    let btn_borrow = document.createElement('button')
    btn_borrow.textContent = "ยืม"
    btn_borrow.id = "btn_borrow"
    btn_borrow.style.backgroundColor = "#51b841"
    btn_borrow.style.border = "2px solid #41a731"
    btn_borrow.style.borderRadius = "5px"
    


    let btn_delete = document.createElement('button')
    btn_delete.textContent = "ลบ"
    btn_delete.id = "btn_delete"
    btn_delete.style.backgroundColor = "#d22b2b"
    btn_delete.style.border = "2px solid #9a2727"
    btn_delete.style.borderRadius = "5px"

    btn_group.append(btn_borrow, btn_delete)
    container.append(li, span, btn_group)
    list.appendChild(container)


  })
};

// ---------- CP6 event ----------
// ฟอร์มเพิ่ม:
//   form.addEventListener("submit", (event) => { ... })
//   event.preventDefault() ก่อน ไม่อย่างนั้นหน้ารีโหลดและ state หาย
//   items = addItem(items, input.value) → saveItems(items) → render(items) → ล้างช่องกรอก
//
// ปุ่มในรายการ: ผูก click ที่ list ครั้งเดียว (event delegation)
//   const button = event.target
//   ถ้าไม่ใช่ HTMLButtonElement ให้ return
//   const id = Number(button.dataset.id)
//   เลือกฟังก์ชันตาม button.dataset.action: borrowItem / returnItem / removeItem
//
// ทุก event ห่อด้วย try/catch แล้วแสดงข้อความ error บนหน้าจอ
//   catch (err) { showMessage(err instanceof Error ? err.message : "เกิดข้อผิดพลาด") }
// ทำสำเร็จให้ showMessage("") เพื่อซ่อนข้อความเก่า

render(items);
showMessage(`ยืมในชื่อ ${USER_ID}`, "info");
