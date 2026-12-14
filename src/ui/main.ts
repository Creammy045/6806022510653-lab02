// หน้าจอ: DOM และ event (CP5–CP6)
// main.ts ไม่มีกฎของระบบเอง ทุกปุ่มเรียกฟังก์ชันใน borrowRules.ts
// ลำดับทุกครั้ง: event → กฎ → saveItems → render
import type { Equipment } from "../types";
import { loadItems, saveItems } from "../data/store";
import { listAvailable,
  addItem,
  borrowItem,
  returnItem,
  removeItem
 } from "../domain/borrowRules";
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
const render = (current: readonly Equipment[]): void => {
  summary.textContent = `มีอุปกรณ์ ${current.length} รายการ · ว่าง 
  ${listAvailable(current).length}`;

  // CP5: วาดรายการอุปกรณ์ใน list (ต่อยอดจาก Lab 1 CP5 ที่ใช้ for...of + createElement("li"))
  // 1. list.replaceChildren() ล้างของเก่าก่อน
  // 2. ทุกชิ้นสร้าง <li> ที่มี
  //    - <span> ข้อความ "กล้อง · ว่าง" หรือ "โปรเจกเตอร์ · อาจารย์ยืม"
  //    - ปุ่ม "ยืม" (dataset.action = "borrow") ถ้าว่าง หรือ "คืน" (dataset.action = "return") ถ้าถูกยืม
  //    - ปุ่ม "ลบ" (dataset.action = "remove")
  //    - ทุกปุ่มใส่ dataset.id = String(item.id)
  // 3. ใช้ textContent เท่านั้น ห้ามใช้ innerHTML กับชื่ออุปกรณ์ (XSS)
  // 4. summary บอกจำนวนที่ว่างด้วย เช่น "มีอุปกรณ์ 4 รายการ · ว่าง 2" (ใช้ listAvailable)
  
  list.replaceChildren(); // ล้างของเก่าก่อน
  
  for (const item of current) { // วาดแต่ละชิ้น
    const li = document.createElement("li");

    const span = document.createElement("span"); // ข้อความชื่ออุปกรณ์และสถานะ
    span.textContent = `${item.name} · ${ // แสดงสถานะ
      item.borrowedBy ? `${item.borrowedBy} ยืม` : "ว่าง"
    }`;
    li.appendChild(span); 

    const actionButton = document.createElement("button"); // ปุ่มยืมหรือคืน
    actionButton.textContent = item.borrowedBy ? "คืน" : "ยืม"; // ถ้า borrowedBy มีค่า → คืน, ถ้าไม่มี → ยืม
    actionButton.dataset.action = item.borrowedBy ? "return" : "borrow"; // กำหนด action ตามสถานะ
    actionButton.dataset.id = String(item.id); // กำหนด id ของอุปกรณ์ใน dataset.id
    li.appendChild(actionButton);

    const removeButton = document.createElement("button"); // ปุ่มลบ
    removeButton.textContent = "ลบ"; // ข้อความปุ่มลบ
    removeButton.dataset.action = "remove"; // กำหนด action เป็น remove
    removeButton.dataset.id = String(item.id); // กำหนด id ของอุปกรณ์ใน dataset.id
    li.appendChild(removeButton); // เพิ่มปุ่มลบลงใน <li>

    list.appendChild(li);
  }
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

// ฟอร์มเพิ่มอุปกรณ์
form.addEventListener("submit", (event) => {
  event.preventDefault();

  try {
    items = addItem(items, input.value);
    saveItems(items);
    render(items);
    input.value = "";
    showMessage("");
  } catch (err) {
    showMessage(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
  }
});

// ปุ่มยืม คืน และลบ (Event Delegation)
list.addEventListener("click", (event) => {
  const button = event.target;

  if (!(button instanceof HTMLButtonElement)) return;

  try {
    const id = Number(button.dataset.id);
    const action = button.dataset.action;

    if (action === "borrow") {
      items = borrowItem(items, id, USER_ID);
    } else if (action === "return") {
      items = returnItem(items, id);
    } else if (action === "remove") {
      items = removeItem(items, id);
    } else {
      return;
    }

    saveItems(items);
    render(items);
    showMessage("");
  } catch (err) {
    showMessage(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
  }
});

render(items);
showMessage(`ยืมในชื่อ ${USER_ID}`, "info");
