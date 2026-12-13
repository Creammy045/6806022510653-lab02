// กฎของระบบยืม-คืน (CP2–CP4)
// ไฟล์นี้ไม่ใช้ document หรือ DOM จึงเทสได้ด้วย npm test
//
// ทุกฟังก์ชัน:
// - รับ readonly Equipment[] และห้ามแก้ array หรือ object ที่รับเข้ามา
// - คืน array ชุดใหม่ (ใช้ filter, map, spread)
// - ทำผิดกฎให้ throw new Error("เหตุผลที่อ่านรู้เรื่อง")
//
// วิธีทำ: ลบบรรทัด return todo(...) ของฟังก์ชันนั้นทิ้ง แล้วเขียนโค้ดเอง
import type { Equipment } from "../types";

/** ยืมพร้อมกันได้ไม่เกินกี่ชิ้นต่อคน */
export const MAX_BORROW = 3;

// ใช้ภายในไฟล์นี้เท่านั้น จึงไม่ export
function countHeld(items: readonly Equipment[], userId: string): number {
  return items.filter((item) => item.borrowedBy === userId).length;
}

// ---------- CP2 ----------

/** คืนเฉพาะอุปกรณ์ที่ status เป็น "available" */
export function listAvailable(items: readonly Equipment[]): Equipment[] {
  return items.filter((item) => item.status === "available");
}

/**
 * ยืมได้เมื่อครบทั้งสามข้อ:
 * 1. มีอุปกรณ์ id นี้อยู่ (ใช้ find แล้วเช็ค undefined)
 * 2. อุปกรณ์ชิ้นนั้นว่าง
 * 3. userId ถือไว้ไม่ถึง MAX_BORROW ชิ้น (ใช้ countHeld)
 * ไม่ผ่านข้อไหนให้ return false (ไม่ต้อง throw)
 */
export function canBorrow(
  items: readonly Equipment[], 
  id: number, 
  userId: string
): boolean {

  // 1. ค้นหาอุปกรณ์ด้วย ID
  const item = items.find((item) => item.id === id);

  // ตรวจสอบว่า find() คืนค่า undefined หรือไม่
  if (item === undefined) return false;

  // 2. ตรวจสอบว่าอุปกรณ์ว่างหรือไม่
  if (item.status !== "available") return false;

  // 3. ตรวจสอบว่าผู้ใช้ถืออุปกรณ์ยังไม่ถึงจำนวนสูงสุด
  if (countHeld(items, userId) >= MAX_BORROW) return false;

  // ผ่านครบทั้ง 3 เงื่อนไข
  return true;
}
// ---------- CP3 ----------

/**
 * คืน array ใหม่ที่ชิ้น id นี้เป็น "borrowed" และ borrowedBy = userId
 * ถ้า canBorrow เป็น false ให้ throw
 */
export function borrowItem(
  items: readonly Equipment[], 
  id: number, 
  userId: string
): Equipment[] {

  // ตรวจสอบว่าผู้ใช้สามารถยืมอุปกรณ์ได้หรือไม่
  if (!canBorrow(items, id, userId)) {
    throw new Error("Cannot borrow this item");
  }

  // สร้าง Array ใหม่ โดยใช้ map() วนตรวจสอบอุปกรณ์ทุกชิ้น
  return items.map((item) => {

    // ถ้าเจออุปกรณ์ที่ตรงกับ id ให้เปลี่ยน status และ borrowedBy
    if (item.id === id) {
      return {
        ...item,
        status: "borrowed",
        borrowedBy: userId,
      };
    }

    // ถ้าไม่ใช่อุปกรณ์ที่ต้องการ ให้คืนค่าเดิม
    return item;
  });
}

/**
 * คืน array ใหม่ที่ชิ้น id นี้กลับเป็น "available" และไม่มี borrowedBy
 * ถ้าไม่มี id นี้ หรือชิ้นนั้นไม่ได้ถูกยืมอยู่ ให้ throw
 */
export function returnItem(
  items: readonly Equipment[], 
  id: number
): Equipment[] {

  // 1. ค้นหาอุปกรณ์จาก ID ที่ต้องการคืน
  const item = items.find((item) => item.id === id);

  // 2. ตรวจสอบว่ามีอุปกรณ์ ID นี้หรือไม่
  if (item === undefined) {
    throw new Error("Item not found");
  }

  // 3. ตรวจสอบว่าอุปกรณ์ถูกยืมอยู่หรือไม่
  if (item.status !== "borrowed") {
    throw new Error("Item is not borrowed");
  }

  // 4. สร้าง Array ใหม่ด้วย map()
  return items.map((item) => {

    // 5. ตรวจสอบ ID ของอุปกรณ์
    if (item.id === id) {

      // 6. แยก borrowedBy ออกจาก Object
      const { borrowedBy, ...rest } = item;

      // 7. คืน Object ใหม่ โดยเปลี่ยนสถานะเป็น available
      return {
        ...rest,
        status: "available"
      };
    }

    // 8. ถ้าไม่ใช่อุปกรณ์ที่ต้องการคืน ให้คืนข้อมูลเดิม
    return item;
  });
}

// ---------- CP4 ----------

/**
 * คืน array ใหม่ที่มีอุปกรณ์ชิ้นใหม่ต่อท้าย status เป็น "available"
 * - ตัดช่องว่างหน้าหลังชื่อ (trim) ถ้าเหลือชื่อว่างให้ throw
 * - id = id ที่มากที่สุดในรายการ + 1 (รายการว่างได้ id 1)
 *   ระวัง: items.length + 1 ได้ id ซ้ำ หลังลบรายการกลางออก
 */
export function addItem(
  items: readonly Equipment[], 
  name: string
): Equipment[] {

  // ตัดช่องว่างหน้าหลังชื่อ
  const trimmedName = name.trim();
  
  // ตรวจสอบว่าชื่อว่างหรือไม่
  if (trimmedName === "") {
    throw new Error("ชื่ออุปกรณ์ไม่สามารถว่างได้");
  }

  // หาค่า id ที่มากที่สุดในรายการ
  const maxId = items.reduce((max, item) => Math.max(max, item.id), 0);

  // สร้างอุปกรณ์ใหม่
  const newItem: Equipment = {
    id: maxId + 1,
    name: trimmedName,
    status: "available"
  };

  // คืน array ใหม่ที่มีอุปกรณ์ใหม่ต่อท้าย
  return [...items, newItem];
}

/** คืน array ใหม่ที่ไม่มีอุปกรณ์ id นี้ */
export function removeItem(
  items: readonly Equipment[], 
  id: number): 
  Equipment[] {

  // ตรวจสอบว่ามีอุปกรณ์ ID นี้หรือไม่
  const item = items.find((item) => item.id === id);

  if (item === undefined) {
    throw new Error("Item not found");
  }

  // คืน array ใหม่ที่ไม่มีอุปกรณ์ id นี้
  return items.filter((item) => item.id !== id);  
}
