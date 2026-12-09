import { createContext, useContext } from 'react'

// Thai UI strings of the DataTable family (amgo is Thai-only — aoocommerce reads these from next-intl UI.DataTable)
export const DT_TEXT = {
  empty: 'ไม่พบข้อมูล',
  hideOptions: 'ซ่อนตัวเลือก',
  showOptions: 'แสดงตัวเลือก',
  hideDetails: 'ซ่อนรายละเอียด',
  showDetails: 'แสดงรายละเอียด',
  recordCount: (n: number) => `${n.toLocaleString()} รายการ`,
  resetLayoutTitle: 'รีเซ็ตความกว้าง/ลำดับคอลัมน์',
  resetLayout: 'รีเซ็ตคอลัมน์',
  dragReorder: 'ลากเพื่อสลับคอลัมน์',
  dragResize: 'ลากเพื่อปรับความกว้าง',
  saveFailed: 'บันทึกไม่สำเร็จ',
  save: 'บันทึก',
  cancel: 'ยกเลิก',
  // pagination
  range: (a: number, b: number, n: number) => `${a.toLocaleString()} - ${b.toLocaleString()} จาก ${n.toLocaleString()} รายการ`,
  perPage: '/หน้า',
  first: 'หน้าแรก',
  prev: 'หน้าก่อน',
  next: 'หน้าถัดไป',
  last: 'หน้าสุดท้าย',
  // column settings
  columnSettings: 'ตั้งค่าคอลัมน์',
  showColumns: 'แสดงคอลัมน์',
}

export type DtText = { [K in keyof typeof DT_TEXT]: (typeof DT_TEXT)[K] extends (...a: infer A) => string ? (...a: A) => string : string }

/** Pages not in Thai (factory label link: en/zh) pass `text` to DataGrid; pieces inside read it here. */
export const DtTextContext = createContext<DtText>(DT_TEXT)
export const useDtText = () => useContext(DtTextContext)
